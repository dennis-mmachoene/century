import "server-only";
import { MongoClient, type Db, type MongoClientOptions } from "mongodb";
import { getEnv, isLocalPreview } from "@/lib/env";

/**
 * One cached MongoClient per server instance.
 *
 * On Vercel each warm function reuses this client instead of opening a new
 * connection pool per request, which prevents connection exhaustion.
 * In dev, the cache lives on globalThis so hot reloads don't leak pools.
 */

const options: MongoClientOptions = {
  // TLS is always on. Atlas requires it; we also refuse to downgrade.
  tls: true,
  tlsAllowInvalidCertificates: false,
  tlsAllowInvalidHostnames: false,
  // Small pool: serverless functions handle one request at a time.
  maxPoolSize: 10,
  minPoolSize: 0,
  maxIdleTimeMS: 60_000,
  serverSelectionTimeoutMS: 8_000,
  // A stalled socket fails after 10 s instead of hanging until the function is killed.
  socketTimeoutMS: 10_000,
  connectTimeoutMS: 8_000,
  appName: "century",
  retryWrites: true,
  enableUtf8Validation: true,
};

type MongoGlobal = typeof globalThis & {
  _centuryMongoClient?: Promise<MongoClient>;
};

const g = globalThis as MongoGlobal;

function isLocalUri(uri: string): boolean {
  return /^mongodb:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(uri);
}

function createClient(): Promise<MongoClient> {
  const env = getEnv();
  // A plain local MongoDB (no TLS) is allowed in development, and for a
  // production build tested on this computer (see isLocalPreview). Never on Vercel.
  const localOnly = env.NODE_ENV !== "production" || isLocalPreview(env);
  const useTls = !(localOnly && isLocalUri(env.MONGODB_URI));
  const client = new MongoClient(env.MONGODB_URI, { ...options, tls: useTls });
  return client.connect();
}

/** Shared client promise. Also handed to the Auth.js MongoDB adapter. */
export function getMongoClient(): Promise<MongoClient> {
  g._centuryMongoClient ??= createClient().catch((err: unknown) => {
    // Reset so the next request can retry instead of reusing a failed promise.
    g._centuryMongoClient = undefined;
    throw err;
  });
  return g._centuryMongoClient;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(getEnv().MONGODB_DB);
}

/** Closes the shared client. For tests and scripts only. */
export async function closeMongoClient(): Promise<void> {
  const pending = g._centuryMongoClient;
  g._centuryMongoClient = undefined;
  if (pending) await (await pending).close();
}
