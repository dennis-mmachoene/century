import "server-only";
import type { Collection, ObjectId } from "mongodb";
import type { TargetChange } from "@/lib/stats/targets";
import { getDb } from "./client";

/**
 * Typed collection handles and index setup.
 * Only the repository layer (`src/lib/repositories`) should import this file.
 */

export const COLLECTIONS = {
  users: "users",
  accounts: "accounts",
  sets: "sets",
  authTokens: "auth_tokens",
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
  /** When the target changed, so past days keep the target they had. */
  targetHistory?: TargetChange[];
  /** Last password change. Sessions that started before it are signed out. */
  passwordChangedAt?: Date;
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
  /** Set when deleted. "Undo" clears it; MongoDB removes the set for good after 24 hours. */
  deletedAt?: Date;
}

/**
 * A single-use link sent by email (password reset or email confirmation).
 * Only a SHA-256 hash of the token is stored, so a database leak can't be
 * used to reset anyone's password.
 */
export interface AuthTokenDoc {
  _id: ObjectId;
  userId: ObjectId;
  purpose: "reset" | "verify";
  tokenHash: string;
  expiresAt: Date;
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
    // TTL: soft-deleted sets are purged 24 hours after deletion. Sets without
    // deletedAt are never touched by this index.
    db
      .collection<SetDoc>(COLLECTIONS.sets)
      .createIndex({ deletedAt: 1 }, { name: "deleted_ttl", expireAfterSeconds: 24 * 60 * 60 }),
    db
      .collection<AuthTokenDoc>(COLLECTIONS.authTokens)
      .createIndex({ tokenHash: 1 }, { unique: true, name: "token_hash_unique" }),
    db
      .collection<AuthTokenDoc>(COLLECTIONS.authTokens)
      .createIndex({ userId: 1, purpose: 1 }, { name: "user_purpose" }),
    // TTL: expired tokens are removed automatically.
    db
      .collection<AuthTokenDoc>(COLLECTIONS.authTokens)
      .createIndex({ expiresAt: 1 }, { name: "expires_ttl", expireAfterSeconds: 0 }),
  ]);
}

/**
 * Older Google sign-ins stored OAuth tokens that Century never uses. Remove
 * them. Matches nothing once clean, so it's cheap to run at start-up.
 */
async function removeStoredOAuthTokens(): Promise<void> {
  const db = await getDb();
  await db.collection(COLLECTIONS.accounts).updateMany(
    {
      $or: [
        { access_token: { $exists: true } },
        { refresh_token: { $exists: true } },
        { id_token: { $exists: true } },
      ],
    },
    {
      $unset: {
        access_token: "",
        refresh_token: "",
        id_token: "",
        expires_at: "",
        token_type: "",
        scope: "",
        session_state: "",
      },
    },
  );
}

/** Creates indexes (and tidies old data) once per server instance. Safe to call often. */
export function ensureIndexes(): Promise<void> {
  indexesReady ??= Promise.all([createIndexes(), removeStoredOAuthTokens()])
    .then(() => undefined)
    .catch((err: unknown) => {
      // Let the next call try again.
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

export async function authTokensCollection(): Promise<Collection<AuthTokenDoc>> {
  await ensureIndexes();
  return (await getDb()).collection<AuthTokenDoc>(COLLECTIONS.authTokens);
}
