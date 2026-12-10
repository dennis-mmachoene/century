"use server";

import { z } from "zod";
import { signOut } from "@/auth";
import { getSessionUserId } from "@/features/auth/server/session";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { saveDetectedTimezone } from "@/lib/repositories/users.repository";
import { rateLimit } from "@/lib/security/rate-limit";
import { timezoneSchema } from "@/lib/validation/common";
import {
  dailyTargetSchema,
  deleteAccountSchema,
  profileSchema,
  timezoneUpdateSchema,
} from "./schemas";
import { deleteAccount, saveSettings } from "./service";

/**
 * Settings Server Actions. Same pattern as the sets actions:
 * session user id → rate limit → strict Zod validation → service → typed result.
 */

const SERVER_ERROR = "Couldn't save that. Please try again.";

async function guard(): Promise<{ userId: string } | { error: ActionResult<never> }> {
  const userId = await getSessionUserId();
  if (!userId) return { error: fail("unauthorized", "Please sign in again.") };
  const limited = await rateLimit("write", userId);
  if (!limited.success) return { error: fail("rate_limited", "Please try again in a moment.") };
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
  } catch {
    console.error("[settings] update failed");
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
  if (!deleteAccountSchema.safeParse(input).success) {
    return fail("validation", 'Type "DELETE" to confirm.');
  }
  try {
    await deleteAccount(g.userId);
  } catch {
    console.error("[settings] account deletion failed");
    return fail("server_error", "Couldn't delete your account. Please try again.");
  }
  // Clears the session cookie. Outside the try so the redirect isn't swallowed.
  await signOut({ redirectTo: "/?deleted=1" });
  return ok(undefined);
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
  } catch {
    console.error("[settings] save detected timezone failed");
    return fail("server_error", "Couldn't save your timezone.");
  }
}
