import "server-only";
import { ObjectId } from "mongodb";
import { setsCollection, type SetDoc } from "@/lib/db/collections";
import { toObjectId } from "@/lib/db/ids";
import type { DayTotal } from "@/lib/stats";

/**
 * All reads and writes of the `sets` collection.
 *
 * SECURITY: every function takes the owner's `userId` (from the server
 * session) and puts it in the query filter. A set id from the client is
 * only ever used together with that userId, so one user can never read,
 * edit or delete another user's sets. Ids are converted with toObjectId,
 * which only accepts 24-char hex strings, never objects like {"$ne": null}.
 *
 * Daily totals come from an aggregation today. A `dailySummaries`
 * collection could replace `findDailyTotals` later without changing callers.
 */

export interface SetRecord {
  id: string;
  reps: number;
  localDate: string;
  /** ISO string (UTC). */
  createdAt: string;
}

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

export async function insertSet(input: {
  userId: string;
  reps: number;
  localDate: string;
  createdAt: Date;
}): Promise<SetRecord> {
  const sets = await setsCollection();
  const doc: SetDoc = {
    _id: new ObjectId(),
    userId: ownerId(input.userId),
    reps: input.reps,
    localDate: input.localDate,
    createdAt: input.createdAt,
  };
  await sets.insertOne(doc);
  return toRecord(doc);
}

/** One day's sets, oldest first. */
export async function findSetsForDay(userId: string, localDate: string): Promise<SetRecord[]> {
  const sets = await setsCollection();
  const docs = await sets
    .find({ userId: ownerId(userId), localDate })
    .sort({ createdAt: 1 })
    .limit(500)
    .toArray();
  return docs.map(toRecord);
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
    { _id, userId: ownerId(userId) },
    { $set: { reps } },
    { returnDocument: "after" },
  );
  return doc ? toRecord(doc) : null;
}

/** Deletes one set, only if this user owns it. Returns the deleted set, or null. */
export async function deleteSetById(userId: string, setId: string): Promise<SetRecord | null> {
  const _id = toObjectId(setId);
  if (!_id) return null;
  const sets = await setsCollection();
  const doc = await sets.findOneAndDelete({ _id, userId: ownerId(userId) });
  return doc ? toRecord(doc) : null;
}

/** The user's most recent set on a given day, if any. */
export async function findLatestSetForDay(
  userId: string,
  localDate: string,
): Promise<SetRecord | null> {
  const sets = await setsCollection();
  const doc = await sets.findOne(
    { userId: ownerId(userId), localDate },
    { sort: { createdAt: -1 } },
  );
  return doc ? toRecord(doc) : null;
}

/** Total reps per local date, oldest first. Optionally only from `fromLocalDate`. */
export async function findDailyTotals(userId: string, fromLocalDate?: string): Promise<DayTotal[]> {
  const sets = await setsCollection();
  const match: { userId: ObjectId; localDate?: { $gte: string } } = { userId: ownerId(userId) };
  if (fromLocalDate) match.localDate = { $gte: fromLocalDate };
  const rows = await sets
    .aggregate<{ _id: string; total: number }>([
      { $match: match },
      { $group: { _id: "$localDate", total: { $sum: "$reps" } } },
      { $sort: { _id: 1 } },
    ])
    .toArray();
  return rows.map((r) => ({ localDate: r._id, total: r.total }));
}

/** Account deletion: removes every set the user owns. */
export async function deleteAllSetsForUser(userId: string): Promise<number> {
  const sets = await setsCollection();
  const res = await sets.deleteMany({ userId: ownerId(userId) });
  return res.deletedCount;
}
