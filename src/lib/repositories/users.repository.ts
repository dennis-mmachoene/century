import "server-only";
import { MongoServerError, ObjectId } from "mongodb";
import { accountsCollection, usersCollection, type UserDoc } from "@/lib/db/collections";
import { toObjectId } from "@/lib/db/ids";
import type { TargetChange } from "@/lib/stats/targets";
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
  /** Past target changes; empty if the target never changed. */
  targetHistory: TargetChange[];
  /** True once the user proved they own the email (link or Google). */
  emailVerified: boolean;
  /** Has an email + password login (false for Google-only accounts). */
  hasPassword: boolean;
  /** Sessions that started before this are no longer accepted. */
  passwordChangedAt: Date | null;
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
    targetHistory: doc.targetHistory ?? [],
    // Google-only accounts (no password) were proven by Google when created.
    emailVerified: Boolean(doc.emailVerified) || !doc.passwordHash,
    hasPassword: Boolean(doc.passwordHash),
    passwordChangedAt: doc.passwordChangedAt ?? null,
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

/**
 * Fills Century's fields for users created by the Auth.js adapter (Google).
 * Google only signs in verified addresses, so the email counts as confirmed.
 */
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
        emailVerified: new Date(),
        createdAt: new Date(),
      },
    },
  );
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const _id = toObjectId(userId);
  if (!_id) return null;
  const users = await usersCollection();
  // The hash is read only to know whether a password exists; it never leaves this file.
  const doc = await users.findOne({ _id });
  return doc ? toProfile(doc) : null;
}

/** For sending reset links: the account behind an email, if any. */
export async function findUserByEmail(
  email: string,
): Promise<{ id: string; name: string; email: string; emailVerified: boolean } | null> {
  const users = await usersCollection();
  const doc = await users.findOne(
    { email },
    { projection: { _id: 1, name: 1, email: 1, emailVerified: 1 } },
  );
  if (!doc) return null;
  return {
    id: doc._id.toHexString(),
    name: doc.name ?? doc.email.split("@")[0] ?? "there",
    email: doc.email,
    emailVerified: Boolean(doc.emailVerified),
  };
}

/** The stored hash, for checking a password before a sensitive action. */
export async function getPasswordHash(userId: string): Promise<string | null> {
  const _id = toObjectId(userId);
  if (!_id) return null;
  const users = await usersCollection();
  const doc = await users.findOne({ _id }, { projection: { passwordHash: 1 } });
  return doc?.passwordHash ?? null;
}

/**
 * Sets a new password after a reset link was used. The link proves the
 * person owns the email, so it is marked as confirmed too. Older sessions
 * are signed out (see passwordChangedAt).
 */
export async function setPasswordFromReset(
  userId: string,
  passwordHash: string,
  now: Date = new Date(),
): Promise<boolean> {
  const _id = toObjectId(userId);
  if (!_id) return false;
  const users = await usersCollection();
  const res = await users.updateOne(
    { _id },
    { $set: { passwordHash, passwordChangedAt: now, emailVerified: now } },
  );
  return res.matchedCount === 1;
}

export async function markEmailVerified(userId: string, now: Date = new Date()): Promise<boolean> {
  const _id = toObjectId(userId);
  if (!_id) return false;
  const users = await usersCollection();
  const res = await users.updateOne({ _id }, { $set: { emailVerified: now } });
  return res.matchedCount === 1;
}

/**
 * Called when someone signs in with Google using an email that already has
 * an unconfirmed email + password account.
 *
 * Google has just proved this person owns the email. Whoever created the
 * unconfirmed account did not, and may not be the same person. So the
 * password is removed (the owner can set one with "Forgot password"), the
 * email is marked as confirmed, and Google is linked to the account.
 * Confirmed accounts are left as they are.
 */
export async function claimUnverifiedAccount(email: string, now: Date = new Date()): Promise<void> {
  const users = await usersCollection();
  await users.updateOne(
    { email, emailVerified: null },
    { $unset: { passwordHash: "" }, $set: { emailVerified: now, passwordChangedAt: now } },
  );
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
  /** Written together with dailyTarget, so past days keep their old target. */
  targetHistory?: TargetChange[];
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
  if (patch.targetHistory !== undefined) $set.targetHistory = patch.targetHistory;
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
 * Account deletion, part 2: removes linked sign-in accounts (Google), then
 * the user record. Sets are deleted first by the caller, so a failure
 * part-way can simply be retried. (Sessions are signed cookies, not rows.)
 */
export async function deleteUserAndAccounts(userId: string): Promise<boolean> {
  const _id = toObjectId(userId);
  if (!_id) return false;
  const [accounts, users] = await Promise.all([accountsCollection(), usersCollection()]);
  await accounts.deleteMany({ userId: _id });
  const res = await users.deleteOne({ _id });
  return res.deletedCount === 1;
}

/** Sign-in providers linked to the account (e.g. "google"), for data export. */
export async function findLinkedProviders(userId: string): Promise<string[]> {
  const _id = toObjectId(userId);
  if (!_id) return [];
  const accounts = await accountsCollection();
  const docs = await accounts
    .find({ userId: _id }, { projection: { provider: 1 }, maxTimeMS: 5000 })
    .toArray();
  return [...new Set(docs.map((d) => d.provider))];
}
