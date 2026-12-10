"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { fail, ok, safeRedirectPath, type ActionResult } from "@/lib/action-result";
import { createPasswordUser } from "@/lib/repositories/users.repository";
import { clientIpFrom, rateLimit, rateLimitMessage } from "@/lib/security/rate-limit";
import { forgotPasswordSchema, resetPasswordSchema, signInSchema, signUpSchema } from "./schemas";
import { resetPassword, sendPasswordReset, sendVerification } from "./server/email-flows";
import { hashPassword } from "./server/password";
import { getActiveUserId } from "./server/session";
import { logError } from "@/lib/log";

/**
 * Auth Server Actions.
 *
 * Next.js checks the Origin header on every Server Action, which blocks
 * cross-site form posts (CSRF). Auth.js adds its own CSRF token to its routes.
 */

const GENERIC_LOGIN_ERROR = "Email or password is incorrect.";
const SERVER_ERROR = "Something went wrong on our side. Please try again.";

/** A success may carry a message to show (e.g. "check your inbox"). */
export type AuthFormState = ActionResult<string | undefined> | null;

function field(formData: FormData, name: string): unknown {
  const v = formData.get(name);
  return typeof v === "string" ? v : undefined;
}

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  if (!parsed.success) return fail("validation", GENERIC_LOGIN_ERROR);

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeRedirectPath(field(formData, "callbackUrl")),
    });
  } catch (err) {
    if (err instanceof CredentialsSignin && err.code === "rate_limited") {
      return fail("rate_limited", rateLimitMessage({ reason: "limited" }));
    }
    if (err instanceof CredentialsSignin && err.code === "unavailable") {
      return fail("server_error", rateLimitMessage({ reason: "unavailable" }));
    }
    if (err instanceof AuthError) return fail("unauthorized", GENERIC_LOGIN_ERROR);
    throw err; // Lets Next.js perform the success redirect.
  }
  return null;
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    password: field(formData, "password"),
    timezone: field(formData, "timezone") || undefined,
  });
  if (!parsed.success) {
    return fail(
      "validation",
      "Please fix the highlighted fields.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const ip = clientIpFrom(await headers());
  const limited = await rateLimit("signUpIp", ip);
  if (!limited.success) return fail("rate_limited", rateLimitMessage(limited));

  const { name, email, password, timezone } = parsed.data;
  const passwordHash = await hashPassword(password);
  const created = await createPasswordUser({ name, email, passwordHash, timezone });
  if (!created.ok) {
    // Deliberately vague, so sign-up can't be used to test which emails exist.
    return fail(
      "conflict",
      "We couldn't create an account with those details. If you already have one, sign in instead.",
    );
  }

  // Sent after the response, so sign-up doesn't wait on the email server.
  const userId = created.id;
  after(() =>
    sendVerification(userId).catch((err: unknown) => logError("auth", "verify email failed", err)),
  );

  try {
    await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  } catch (err) {
    if (err instanceof AuthError) {
      return fail("server_error", "Your account was created. Please sign in.");
    }
    throw err;
  }
  return null;
}

export async function googleSignInAction(formData: FormData): Promise<void> {
  const redirectTo = safeRedirectPath(field(formData, "callbackUrl"));
  // For "confirm it's you", make Google ask instead of signing in silently.
  const params = field(formData, "reauth") === "1" ? { prompt: "select_account" } : undefined;
  await signIn("google", { redirectTo }, params);
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}

const RESET_SENT =
  "If an account uses that email, we've sent a link to reset the password. It works for 30 minutes. Check your spam folder too.";

/**
 * Step 1 of "Forgot password". Always gives the same answer, and does the
 * work after responding, so neither the message nor the timing reveals
 * whether an account exists.
 */
export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: field(formData, "email") });
  if (!parsed.success) {
    return fail("validation", "Enter a valid email", z.flattenError(parsed.error).fieldErrors);
  }
  const { email } = parsed.data;
  const ip = clientIpFrom(await headers());
  for (const check of await Promise.all([
    rateLimit("emailSendIp", ip),
    rateLimit("emailSendAddress", email),
  ])) {
    if (!check.success) return fail("rate_limited", rateLimitMessage(check));
  }
  after(() =>
    sendPasswordReset(email).catch((err: unknown) => logError("auth", "reset email failed", err)),
  );
  return ok(RESET_SENT);
}

const LINK_INVALID = "This reset link has expired or was already used. Ask for a new one below.";

/** Step 2: the link from the email, plus a new password. */
export async function resetPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: field(formData, "token"),
    password: field(formData, "password"),
    confirm: field(formData, "confirm"),
  });
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    if (fields.token) return fail("not_found", LINK_INVALID);
    return fail("validation", "Please fix the highlighted fields.", fields);
  }
  let done: boolean;
  try {
    done = await resetPassword(parsed.data.token, parsed.data.password);
  } catch (err) {
    void logError("auth", "password reset failed", err);
    return fail("server_error", SERVER_ERROR);
  }
  if (!done) return fail("not_found", LINK_INVALID);
  redirect("/sign-in?reset=1");
}

/** Sends a new email confirmation link to the signed-in user. */
export async function resendVerificationAction(): Promise<ActionResult<string>> {
  let userId: string | null;
  try {
    userId = await getActiveUserId();
  } catch {
    return fail("server_error", SERVER_ERROR);
  }
  if (!userId) return fail("unauthorized", "Your session has ended. Please sign in again.");
  const limited = await rateLimit("emailSendAddress", `user:${userId}`);
  if (!limited.success) return fail("rate_limited", rateLimitMessage(limited));
  const id = userId;
  after(() =>
    sendVerification(id).catch((err: unknown) => logError("auth", "verify email failed", err)),
  );
  return ok("Sent. Check your inbox (and spam folder) for the link.");
}
