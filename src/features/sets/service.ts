import "server-only";
import {
  deleteSetById,
  findLatestSetForDay,
  insertSet,
  updateSetReps,
  type SetRecord,
} from "@/lib/repositories/sets.repository";
import { getUserProfile } from "@/lib/repositories/users.repository";
import { localDateOf } from "@/lib/time/local-date";

/**
 * Business rules for sets. Callers pass the userId from the server session;
 * the service never accepts it from the client. Inputs are already validated.
 */

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; code: "not_found" | "invalid" };

/** How far back "undo delete" may restore a set. */
const RESTORE_WINDOW_MS = 24 * 60 * 60 * 1000;
/** Allowed clock difference between browser and server. */
const CLOCK_SKEW_MS = 2 * 60 * 1000;

async function timezoneOf(userId: string): Promise<string | null> {
  const profile = await getUserProfile(userId);
  return profile?.timezone ?? null;
}

/** Logs a set now. Its local date is computed here, from the user's timezone. */
export async function logSet(
  userId: string,
  reps: number,
  now: Date = new Date(),
): Promise<ServiceResult<SetRecord>> {
  const tz = await timezoneOf(userId);
  if (!tz) return { ok: false, code: "not_found" };
  const set = await insertSet({ userId, reps, localDate: localDateOf(now, tz), createdAt: now });
  return { ok: true, data: set };
}

export async function editSet(
  userId: string,
  setId: string,
  reps: number,
): Promise<ServiceResult<SetRecord>> {
  const set = await updateSetReps(userId, setId, reps);
  return set ? { ok: true, data: set } : { ok: false, code: "not_found" };
}

export async function deleteSet(userId: string, setId: string): Promise<ServiceResult<SetRecord>> {
  const set = await deleteSetById(userId, setId);
  return set ? { ok: true, data: set } : { ok: false, code: "not_found" };
}

/** Removes the most recent set logged today. */
export async function undoLastSet(
  userId: string,
  now: Date = new Date(),
): Promise<ServiceResult<SetRecord>> {
  const tz = await timezoneOf(userId);
  if (!tz) return { ok: false, code: "not_found" };
  const latest = await findLatestSetForDay(userId, localDateOf(now, tz));
  if (!latest) return { ok: false, code: "not_found" };
  return deleteSet(userId, latest.id);
}

/**
 * Puts back a set the user just deleted (the "Undo" in the toast).
 * Only recent times are accepted, so this can't be used to backfill history.
 */
export async function restoreSet(
  userId: string,
  reps: number,
  createdAtIso: string,
  now: Date = new Date(),
): Promise<ServiceResult<SetRecord>> {
  const createdAt = new Date(createdAtIso);
  const age = now.getTime() - createdAt.getTime();
  if (Number.isNaN(age) || age < -CLOCK_SKEW_MS || age > RESTORE_WINDOW_MS) {
    return { ok: false, code: "invalid" };
  }
  const tz = await timezoneOf(userId);
  if (!tz) return { ok: false, code: "not_found" };
  const set = await insertSet({ userId, reps, localDate: localDateOf(createdAt, tz), createdAt });
  return { ok: true, data: set };
}
