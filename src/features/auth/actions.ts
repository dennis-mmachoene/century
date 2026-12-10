"use server";

import { headers } from "next/headers";
import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { fail, safeRedirectPath, type ActionResult } from "@/lib/action-result";
import { createPasswordUser } from "@/lib/repositories/users.repository";
import { clientIpFrom, rateLimit } from "@/lib/security/rate-limit";
import { signInSchema, signUpSchema } from "./schemas";
import { hashPassword } from "./server/password";

/**
 * Auth Server Actions.
 *
 * Next.js checks the Origin header on every Server Action, which blocks
 * cross-site form posts (CSRF). Auth.js adds its own CSRF token to its routes.
 */

const GENERIC_LOGIN_ERROR = "Email or password is incorrect.";
const RATE_LIMIT_ERROR = "Too many attempts. Please wait a few minutes and try again.";

export type AuthFormState = ActionResult | null;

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
      return fail("rate_limited", RATE_LIMIT_ERROR);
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
  if (!limited.success) return fail("rate_limited", RATE_LIMIT_ERROR);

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
  await signIn("google", { redirectTo: safeRedirectPath(field(formData, "callbackUrl")) });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
