import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { authTokensCollection, type AuthTokenDoc } from "@/lib/db/collections";
import { toObjectId } from "@/lib/db/ids";

export type TokenPurpose = AuthTokenDoc["purpose"];

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Creates a new single-use token and returns the raw value (to put in the
 * email link). Any older token for the same purpose stops working.
 */
export async function createToken(
  userId: string,
  purpose: TokenPurpose,
  ttlMs: number,
  now: Date = new Date(),
): Promise<string> {
  const owner = toObjectId(userId);
  if (!owner) throw new Error("Invalid user id");
  const token = randomBytes(32).toString("base64url");
  const tokens = await authTokensCollection();
  await tokens.deleteMany({ userId: owner, purpose });
  await tokens.insertOne({
    _id: new ObjectId(),
    userId: owner,
    purpose,
    tokenHash: hashToken(token),
    expiresAt: new Date(now.getTime() + ttlMs),
    createdAt: now,
  });
  return token;
}

/**
 * Uses up a token: deletes it and returns its user id, in one atomic step,
 * so the same link can never work twice. Expired or unknown tokens give null.
 */
export async function consumeToken(
  token: string,
  purpose: TokenPurpose,
  now: Date = new Date(),
): Promise<string | null> {
  const tokens = await authTokensCollection();
  const doc = await tokens.findOneAndDelete({
    tokenHash: hashToken(token),
    purpose,
    expiresAt: { $gt: now },
  });
  return doc ? doc.userId.toHexString() : null;
}

/** Removes every token a user has (after a password change or account deletion). */
export async function deleteTokensForUser(userId: string): Promise<void> {
  const owner = toObjectId(userId);
  if (!owner) return;
  const tokens = await authTokensCollection();
  await tokens.deleteMany({ userId: owner });
}
