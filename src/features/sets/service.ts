import "server-only";
import {
  insertSet,
  restoreSet as restoreSetInDb,
  softDeleteSet,
  updateSetReps,
  type SetRecord,
} from "@/lib/repositories/sets.repository";
import { getUserProfile } from "@/lib/repositories/users.repository";
import { localDateOf } from "@/lib/time/local-date";

/**
 * Business rules for sets. Callers pass the userId from the server session;
 * the service never accepts it from the client. Inputs are already validated.
 */

export type ServiceResult<T> =
  { ok: true; data: T } | { ok: false; code: "not_found" | "invalid" | "no_account" };

/**
 * Logs a set. Its local date is computed here, from the user's timezone.
 * Idempotent on `id`: a retried request returns the set already stored.
 */
export async function logSet(
  userId: string,
  id: string,
  reps: number,
  now: Date = new Date(),
): Promise<ServiceResult<SetRecord>> {
  const profile = await getUserProfile(userId);
  // The session outlived the account (deleted elsewhere): treat as signed out.
  if (!profile) return { ok: false, code: "no_account" };
  const res = await insertSet({
    id,
    userId,
    reps,
    localDate: localDateOf(now, profile.timezone),
    createdAt: now,
  });
  return res.ok ? { ok: true, data: res.set } : { ok: false, code: "invalid" };
}

export async function editSet(
  userId: string,
  setId: string,
  reps: number,
): Promise<ServiceResult<SetRecord>> {
  const set = await updateSetReps(userId, setId, reps);
  return set ? { ok: true, data: set } : { ok: false, code: "not_found" };
}

/** Soft delete: the set can be restored with `restoreSet` for 24 hours. */
export async function deleteSet(userId: string, setId: string): Promise<ServiceResult<SetRecord>> {
  const set = await softDeleteSet(userId, setId);
  return set ? { ok: true, data: set } : { ok: false, code: "not_found" };
}

/** Undo a delete: brings back that exact set, with its original time and day. */
export async function restoreSet(userId: string, setId: string): Promise<ServiceResult<SetRecord>> {
  const set = await restoreSetInDb(userId, setId);
  return set ? { ok: true, data: set } : { ok: false, code: "not_found" };
}
