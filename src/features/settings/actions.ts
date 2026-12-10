"use server";

import { z } from "zod";
import { signOut } from "@/auth";
import { verifyPassword } from "@/features/auth/server/password";
import { getActiveUserId, getSession, signedInWithin } from "@/features/auth/server/session";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getPasswordHash, saveDetectedTimezone } from "@/lib/repositories/users.repository";
import { rateLimit, rateLimitMessage } from "@/lib/security/rate-limit";
import { timezoneSchema } from "@/lib/validation/common";
import {
  dailyTargetSchema,
  deleteAccountSchema,
  profileSchema,
  REAUTH_WINDOW_SECONDS,
  timezoneUpdateSchema,
} from "./schemas";
import { deleteAccount, saveSettings } from "./service";
import { logError } from "@/lib/log";

/**
 * Settings Server Actions. Same pattern as the sets actions:
 * session user id → rate limit → strict Zod validation → service → typed result.
 */

const SERVER_ERROR = "Couldn't save that. Please try again.";

async function guard(): Promise<{ userId: string } | { error: ActionResult<never> }> {
  let userId: string | null;
  try {
    userId = await getActiveUserId();
  } catch (err) {
    void logError("settings", "session check failed", err);
    return { error: fail("server_error", SERVER_ERROR) };
  }
  if (!userId)
    return { error: fail("unauthorized", "Your session has ended. Please sign in again.") };
  const limited = await rateLimit("write", userId);
  if (!limited.success) return { error: fail("rate_limited", rateLimitMessage(limited)) };
  return { userId };
}

async function update<S extends z.ZodType<Record<string, unknown>>>(
  schema: S,
  input: unknown,
): Promise<ActionResult<z.infer<S>>> {
  const g = await guard();
  if ("error" in g) return g.error;
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "validation",
      parsed.error.issues[0]?.message ?? "That doesn't look right.",
      z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    );
  }
  try {
    const saved = await saveSettings(g.userId, parsed.data);
    return saved
      ? ok(parsed.data)
      : fail("not_found", "Your account wasn't found. Please sign in again.");
  } catch (err) {
    void logError("settings", "update failed", err);
    return fail("server_error", SERVER_ERROR);
  }
}

export async function updateProfileAction(input: unknown) {
  return update(profileSchema, input);
}

export async function updateDailyTargetAction(input: unknown) {
  return update(dailyTargetSchema, input);
}

export async function updateTimezoneAction(input: unknown) {
  return update(timezoneUpdateSchema, input);
}

/**
 * Permanently deletes the account and all its data, then signs out.
 * On success this redirects to the landing page and never returns.
 */
export async function deleteAccountAction(input: unknown): Promise<ActionResult> {
  const g = await guard();
  if ("error" in g) return g.error;
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return fail("validation", 'Type "DELETE" to confirm.');

  // Prove it's really you: an unlocked phone shouldn't be enough to erase everything.
  const proof = await checkIdentity(g.userId, parsed.data.password);
  if (proof) return proof;

  try {
    await deleteAccount(g.userId);
  } catch (err) {
    void logError("settings", "account deletion failed", err);
    return fail("server_error", "Couldn't delete your account. Please try again.");
  }
  // Clears the session cookie. Outside the try so the redirect isn't swallowed.
  await signOut({ redirectTo: "/?deleted=1" });
  return ok(undefined);
}

/** Returns an error if the person couldn't prove it's them, or null if they did. */
async function checkIdentity(
  userId: string,
  password: string | undefined,
): Promise<ActionResult<never> | null> {
  try {
    const hash = await getPasswordHash(userId);
    if (hash) {
      const limited = await rateLimit("reauth", userId);
      if (!limited.success) return fail("rate_limited", rateLimitMessage(limited));
      const ok = password ? await verifyPassword(password, hash) : false;
      return ok
        ? null
        : fail("validation", "That password isn't right.", {
            password: ["That password isn't right."],
          });
    }
    // Google-only account: needs a recent Google sign-in.
    return signedInWithin(await getSession(), REAUTH_WINDOW_SECONDS)
      ? null
      : fail(
          "reauth_required",
          "For your safety, sign in with Google again to delete your account.",
        );
  } catch (err) {
    void logError("settings", "identity check failed", err);
    return fail("server_error", "Couldn't delete your account. Please try again.");
  }
}

const detectedTimezoneSchema = z.object({ timezone: timezoneSchema }).strict();

/**
 * Called once by the dashboard when the account's timezone was never set
 * (e.g. a new Google sign-up on UTC). Does nothing if the user already chose one.
 */
export async function saveDetectedTimezoneAction(
  input: unknown,
): Promise<ActionResult<{ changed: boolean }>> {
  const g = await guard();
  if ("error" in g) return g.error;
  const parsed = detectedTimezoneSchema.safeParse(input);
  if (!parsed.success) return fail("validation", "Unknown timezone.");
  try {
    return ok({ changed: await saveDetectedTimezone(g.userId, parsed.data.timezone) });
  } catch (err) {
    void logError("settings", "save detected timezone failed", err);
    return fail("server_error", "Couldn't save your timezone.");
  }
}
