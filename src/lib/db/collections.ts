import "server-only";
import type { Collection, ObjectId } from "mongodb";
import { getDb } from "./client";

/**
 * Typed collection handles and index setup.
 * Only the repository layer (`src/lib/repositories`) should import this file.
 */

export const COLLECTIONS = {
  users: "users",
  accounts: "accounts",
  sets: "sets",
} as const;

/** Auth.js user fields plus Century's own fields. */
export interface UserDoc {
  _id: ObjectId;
  name?: string | null;
  email: string;
  emailVerified?: Date | null;
  image?: string | null;
  /** Only present for email + password users. Never leaves the server. */
  passwordHash?: string;
  /** IANA timezone, e.g. "Africa/Johannesburg". */
  timezone?: string;
  /** False until the browser's detected timezone has been saved or the user picked one. */
  timezoneConfirmed?: boolean;
  dailyTarget?: number;
  createdAt?: Date;
}

/** Auth.js linked OAuth account. Tokens are stored by the adapter. */
export interface AccountDoc {
  _id: ObjectId;
  userId: ObjectId;
  type: string;
  provider: string;
  providerAccountId: string;
}

/** One logged set of push-ups. */
export interface SetDoc {
  _id: ObjectId;
  userId: ObjectId;
  reps: number;
  /** YYYY-MM-DD in the user's timezone at the time of writing. */
  localDate: string;
  /** UTC instant the set was logged. */
  createdAt: Date;
}

let indexesReady: Promise<void> | undefined;

async function createIndexes(): Promise<void> {
  const db = await getDb();
  await Promise.all([
    db
      .collection<UserDoc>(COLLECTIONS.users)
      .createIndex({ email: 1 }, { unique: true, name: "email_unique" }),
    db
      .collection<AccountDoc>(COLLECTIONS.accounts)
      .createIndex(
        { provider: 1, providerAccountId: 1 },
        { unique: true, name: "provider_account_unique" },
      ),
    db.collection<AccountDoc>(COLLECTIONS.accounts).createIndex({ userId: 1 }, { name: "userId" }),
    db
      .collection<SetDoc>(COLLECTIONS.sets)
      .createIndex({ userId: 1, localDate: 1 }, { name: "user_localDate" }),
    db
      .collection<SetDoc>(COLLECTIONS.sets)
      .createIndex({ userId: 1, createdAt: -1 }, { name: "user_createdAt_desc" }),
  ]);
}

/** Creates indexes once per server instance. Safe to call often. */
export function ensureIndexes(): Promise<void> {
  indexesReady ??= createIndexes().catch((err: unknown) => {
    indexesReady = undefined;
    throw err;
  });
  return indexesReady;
}

export async function usersCollection(): Promise<Collection<UserDoc>> {
  await ensureIndexes();
  return (await getDb()).collection<UserDoc>(COLLECTIONS.users);
}

export async function accountsCollection(): Promise<Collection<AccountDoc>> {
  await ensureIndexes();
  return (await getDb()).collection<AccountDoc>(COLLECTIONS.accounts);
}

export async function setsCollection(): Promise<Collection<SetDoc>> {
  await ensureIndexes();
  return (await getDb()).collection<SetDoc>(COLLECTIONS.sets);
}
