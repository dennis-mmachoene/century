"use server";

import type { z } from "zod";
import { getActiveUserId } from "@/features/auth/server/session";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import type { SetRecord } from "@/lib/repositories/sets.repository";
import { rateLimit } from "@/lib/security/rate-limit";
import { deleteSetSchema, editSetSchema, logSetSchema, restoreSetSchema } from "./schemas";
import * as service from "./service";
import { logError } from "@/lib/log";

/**
 * Server Actions for sets.
 *
 * Every action:
 * 1. Reads the user id from the server session (never from the input).
 * 2. Applies the per-user write rate limit.
 * 3. Validates the input with a strict Zod schema.
 * 4. Calls the service, which scopes every query to that user.
 * 5. Returns a typed result with a friendly message, never internal details.
 *
 * Next.js checks the Origin header on Server Actions, which blocks CSRF.
 */

const NOT_FOUND = "That set no longer exists. Refresh to see the latest.";
const SIGNED_OUT = "Your session has ended. Please sign in again.";
const SERVER_ERROR = "Something went wrong. Your sets are safe. Please try again.";

type Handler<S extends z.ZodType> = (
  userId: string,
  input: z.infer<S>,
) => Promise<service.ServiceResult<SetRecord>>;

async function run<S extends z.ZodType>(
  schema: S,
  raw: unknown,
  handler: Handler<S>,
): Promise<ActionResult<SetRecord>> {
  let userId: string | null;
  try {
    userId = await getActiveUserId();
  } catch (err) {
    void logError("sets", "session check failed", err);
    return fail("server_error", SERVER_ERROR);
  }
  if (!userId) return fail("unauthorized", SIGNED_OUT);

  const limited = await rateLimit("write", userId);
  if (!limited.success)
    return fail("rate_limited", "You're going fast! Wait a moment and try again.");

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return fail("validation", parsed.error.issues[0]?.message ?? "That doesn't look right.");
  }

  try {
    const result = await handler(userId, parsed.data);
    if (result.ok) return ok(result.data);
    if (result.code === "no_account") return fail("unauthorized", SIGNED_OUT);
    if (result.code === "invalid")
      return fail("validation", "That set couldn't be saved. Please try again.");
    return fail("not_found", NOT_FOUND);
  } catch (err) {
    // No user data in the log, and no stack trace to the client.
    void logError("sets", "action failed", err);
    return fail("server_error", SERVER_ERROR);
  }
}

export async function logSetAction(input: unknown): Promise<ActionResult<SetRecord>> {
  return run(logSetSchema, input, (userId, { id, reps }) => service.logSet(userId, id, reps));
}

export async function editSetAction(input: unknown): Promise<ActionResult<SetRecord>> {
  return run(editSetSchema, input, (userId, { setId, reps }) =>
    service.editSet(userId, setId, reps),
  );
}

export async function deleteSetAction(input: unknown): Promise<ActionResult<SetRecord>> {
  return run(deleteSetSchema, input, (userId, { setId }) => service.deleteSet(userId, setId));
}

export async function restoreSetAction(input: unknown): Promise<ActionResult<SetRecord>> {
  return run(restoreSetSchema, input, (userId, { setId }) => service.restoreSet(userId, setId));
}
