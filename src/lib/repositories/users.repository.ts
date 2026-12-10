import "server-only";
import { MongoServerError, ObjectId } from "mongodb";
import { getDb } from "@/lib/db/client";
import { accountsCollection, usersCollection, type UserDoc } from "@/lib/db/collections";
import { toObjectId } from "@/lib/db/ids";
import { DEFAULT_DAILY_TARGET, DEFAULT_TIMEZONE } from "@/lib/validation/common";

/**
 * All reads and writes of the `users` collection go through here.
 * Callers pass plain, already-validated values. Every query uses fixed
 * field names, so user input can never become a query operator.
 */

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  image: string | null;
  timezone: string;
  timezoneConfirmed: boolean;
  dailyTarget: number;
  createdAt: Date;
}

/** Internal shape used only by the Credentials sign-in flow. */
export interface CredentialUser {
  id: string;
  name: string | null;
  email: string;
  passwordHash: string | null;
}

function toProfile(doc: UserDoc): UserProfile {
  return {
    id: doc._id.toHexString(),
    name: doc.name ?? doc.email.split("@")[0] ?? "",
    email: doc.email,
    image: doc.image ?? null,
    timezone: doc.timezone ?? DEFAULT_TIMEZONE,
    timezoneConfirmed: doc.timezoneConfirmed ?? false,
    dailyTarget: doc.dailyTarget ?? DEFAULT_DAILY_TARGET,
    createdAt: doc.createdAt ?? doc._id.getTimestamp(),
  };
}

export async function findCredentialUserByEmail(email: string): Promise<CredentialUser | null> {
  const users = await usersCollection();
  const doc = await users.findOne(
    { email },
    { projection: { _id: 1, name: 1, email: 1, passwordHash: 1 } },
  );
  if (!doc) return null;
  return {
    id: doc._id.toHexString(),
    name: doc.name ?? null,
    email: doc.email,
    passwordHash: doc.passwordHash ?? null,
  };
}

export type CreateUserResult = { ok: true; id: string } | { ok: false; reason: "email_taken" };

export async function createPasswordUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  timezone?: string;
}): Promise<CreateUserResult> {
  const users = await usersCollection();
  try {
    const result = await users.insertOne({
      _id: new ObjectId(),
      name: input.name,
      email: input.email,
      emailVerified: null,
      image: null,
      passwordHash: input.passwordHash,
      timezone: input.timezone ?? DEFAULT_TIMEZONE,
      timezoneConfirmed: Boolean(input.timezone),
      dailyTarget: DEFAULT_DAILY_TARGET,
      createdAt: new Date(),
    });
    return { ok: true, id: result.insertedId.toHexString() };
  } catch (err) {
    if (err instanceof MongoServerError && err.code === 11000) {
      return { ok: false, reason: "email_taken" };
    }
    throw err;
  }
}

/** Fills Century's fields for users created by the Auth.js adapter (Google). */
export async function applyNewUserDefaults(userId: string): Promise<void> {
  const _id = toObjectId(userId);
  if (!_id) return;
  const users = await usersCollection();
  await users.updateOne(
    { _id, dailyTarget: { $exists: false } },
    {
      $set: {
        dailyTarget: DEFAULT_DAILY_TARGET,
        timezone: DEFAULT_TIMEZONE,
        timezoneConfirmed: false,
        createdAt: new Date(),
      },
    },
  );
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const _id = toObjectId(userId);
  if (!_id) return null;
  const users = await usersCollection();
  const doc = await users.findOne({ _id }, { projection: { passwordHash: 0 } });
  return doc ? toProfile(doc) : null;
}

/**
 * Saves the browser-detected timezone, but only if the user hasn't confirmed
 * one yet (new Google sign-ups start on UTC). Returns true if it changed.
 */
export async function saveDetectedTimezone(userId: string, timezone: string): Promise<boolean> {
  const _id = toObjectId(userId);
  if (!_id) return false;
  const users = await usersCollection();
  const res = await users.updateOne(
    { _id, timezoneConfirmed: { $ne: true } },
    { $set: { timezone, timezoneConfirmed: true } },
  );
  return res.modifiedCount === 1;
}

export interface SettingsPatch {
  name?: string;
  dailyTarget?: number;
  timezone?: string;
}

/**
 * Updates the signed-in user's own settings. Only these three fields can
 * ever be written here; values are validated by the caller.
 * Choosing a timezone marks it as confirmed, so auto-detection stops.
 */
export async function updateUserSettings(userId: string, patch: SettingsPatch): Promise<boolean> {
  const _id = toObjectId(userId);
  if (!_id) return false;
  const $set: Partial<UserDoc> = {};
  if (patch.name !== undefined) $set.name = patch.name;
  if (patch.dailyTarget !== undefined) $set.dailyTarget = patch.dailyTarget;
  if (patch.timezone !== undefined) {
    $set.timezone = patch.timezone;
    $set.timezoneConfirmed = true;
  }
  if (Object.keys($set).length === 0) return true;
  const users = await usersCollection();
  const res = await users.updateOne({ _id }, { $set });
  return res.matchedCount === 1;
}

/**
 * Account deletion, part 2: removes linked sign-in accounts (Google), any
 * stored sessions, then the user record itself. Sets are deleted first by
 * the caller, so a failure part-way can simply be retried.
 */
export async function deleteUserAndAccounts(userId: string): Promise<boolean> {
  const _id = toObjectId(userId);
  if (!_id) return false;
  const [accounts, users, db] = await Promise.all([
    accountsCollection(),
    usersCollection(),
    getDb(),
  ]);
  await accounts.deleteMany({ userId: _id });
  // Not used with JWT sessions, but cleared in case the strategy ever changes.
  await db.collection("sessions").deleteMany({ userId: _id });
  const res = await users.deleteOne({ _id });
  return res.deletedCount === 1;
}
