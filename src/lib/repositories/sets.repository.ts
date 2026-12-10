import "server-only";
import { MongoServerError, type ObjectId } from "mongodb";
import { setsCollection, type SetDoc } from "@/lib/db/collections";
import { toObjectId } from "@/lib/db/ids";
import type { DayTotal } from "@/lib/stats";

/**
 * All reads and writes of the `sets` collection.
 *
 * SECURITY: every function takes the owner's `userId` (from the server
 * session) and puts it in the query filter, so one user can never read,
 * edit or delete another user's sets. Ids go through `toObjectId`, which
 * only accepts 24-char hex strings, never objects like {"$ne": null}.
 *
 * Deleted sets are soft-deleted (`deletedAt`) so "Undo" can restore the exact
 * set; a TTL index removes them for good after 24 hours. Every read ignores them.
 */

export interface SetRecord {
  id: string;
  reps: number;
  localDate: string;
  /** ISO string (UTC). */
  createdAt: string;
}

/** Most sets returned for one day. A day with more is flagged as truncated. */
export const DAY_SET_LIMIT = 1000;
/** Upper bound for any single query, so a slow database can't hang a request. */
const MAX_TIME_MS = 5_000;

const notDeleted = { deletedAt: { $exists: false } } as const;

function toRecord(doc: SetDoc): SetRecord {
  return {
    id: doc._id.toHexString(),
    reps: doc.reps,
    localDate: doc.localDate,
    createdAt: doc.createdAt.toISOString(),
  };
}

function ownerId(userId: string): ObjectId {
  const id = toObjectId(userId);
  // The session always holds a valid id; anything else is a bug, not user error.
  if (!id) throw new Error("Invalid session user id");
  return id;
}

export type InsertResult =
  { ok: true; set: SetRecord; created: boolean } | { ok: false; reason: "id_conflict" };

/**
 * Inserts a set with an id chosen by the client when the user tapped.
 * Idempotent: sending the same id again (a retry after a lost response)
 * returns the set that is already stored instead of creating a duplicate.
 */
export async function insertSet(input: {
  id: string;
  userId: string;
  reps: number;
  localDate: string;
  createdAt: Date;
}): Promise<InsertResult> {
  const _id = toObjectId(input.id);
  if (!_id) return { ok: false, reason: "id_conflict" };
  const userId = ownerId(input.userId);
  const sets = await setsCollection();
  const doc: SetDoc = {
    _id,
    userId,
    reps: input.reps,
    localDate: input.localDate,
    createdAt: input.createdAt,
  };
  try {
    await sets.insertOne(doc);
    return { ok: true, set: toRecord(doc), created: true };
  } catch (err) {
    if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    // Same id again: return what's stored, but only if this user owns it.
    const existing = await sets.findOne({ _id, userId }, { maxTimeMS: MAX_TIME_MS });
    if (existing && !existing.deletedAt)
      return { ok: true, set: toRecord(existing), created: false };
    return { ok: false, reason: "id_conflict" };
  }
}

/** One day's sets, oldest first. */
export async function findSetsForDay(
  userId: string,
  localDate: string,
): Promise<{ sets: SetRecord[]; truncated: boolean }> {
  const sets = await setsCollection();
  const docs = await sets
    .find({ userId: ownerId(userId), localDate, ...notDeleted }, { maxTimeMS: MAX_TIME_MS })
    .sort({ createdAt: 1 })
    .limit(DAY_SET_LIMIT + 1)
    .toArray();
  return {
    sets: docs.slice(0, DAY_SET_LIMIT).map(toRecord),
    truncated: docs.length > DAY_SET_LIMIT,
  };
}

/** Changes the reps of one set, only if this user owns it. Null if not found. */
export async function updateSetReps(
  userId: string,
  setId: string,
  reps: number,
): Promise<SetRecord | null> {
  const _id = toObjectId(setId);
  if (!_id) return null;
  const sets = await setsCollection();
  const doc = await sets.findOneAndUpdate(
    { _id, userId: ownerId(userId), ...notDeleted },
    { $set: { reps } },
    { returnDocument: "after", maxTimeMS: MAX_TIME_MS },
  );
  return doc ? toRecord(doc) : null;
}

/** Soft-deletes one set, only if this user owns it. Returns the set, or null. */
export async function softDeleteSet(userId: string, setId: string): Promise<SetRecord | null> {
  const _id = toObjectId(setId);
  if (!_id) return null;
  const sets = await setsCollection();
  const doc = await sets.findOneAndUpdate(
    { _id, userId: ownerId(userId), ...notDeleted },
    { $set: { deletedAt: new Date() } },
    { returnDocument: "after", maxTimeMS: MAX_TIME_MS },
  );
  return doc ? toRecord(doc) : null;
}

/** "Undo delete": restores a set this user deleted (within the 24-hour window). */
export async function restoreSet(userId: string, setId: string): Promise<SetRecord | null> {
  const _id = toObjectId(setId);
  if (!_id) return null;
  const sets = await setsCollection();
  const doc = await sets.findOneAndUpdate(
    { _id, userId: ownerId(userId), deletedAt: { $exists: true } },
    { $unset: { deletedAt: "" } },
    { returnDocument: "after", maxTimeMS: MAX_TIME_MS },
  );
  return doc ? toRecord(doc) : null;
}

/** Total reps per local date, oldest first. */
export async function findDailyTotals(userId: string): Promise<DayTotal[]> {
  const sets = await setsCollection();
  const rows = await sets
    .aggregate<{ _id: string; total: number }>(
      [
        { $match: { userId: ownerId(userId), ...notDeleted } },
        { $group: { _id: "$localDate", total: { $sum: "$reps" } } },
        { $sort: { _id: 1 } },
      ],
      { maxTimeMS: MAX_TIME_MS },
    )
    .toArray();
  return rows.map((r) => ({ localDate: r._id, total: r.total }));
}

/** Every set the user has (for data export), oldest first. */
export async function findAllSets(userId: string): Promise<SetRecord[]> {
  const sets = await setsCollection();
  const docs = await sets
    .find({ userId: ownerId(userId), ...notDeleted }, { maxTimeMS: 15_000 })
    .sort({ createdAt: 1 })
    .toArray();
  return docs.map(toRecord);
}

/** Account deletion: removes every set the user owns, including soft-deleted ones. */
export async function deleteAllSetsForUser(userId: string): Promise<number> {
  const sets = await setsCollection();
  const res = await sets.deleteMany({ userId: ownerId(userId) });
  return res.deletedCount;
}
