import "server-only";
import bcrypt from "bcryptjs";

/** bcrypt cost factor. 12 takes roughly 200-300 ms per hash on a modern CPU. */
export const BCRYPT_COST = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

let dummyHash: Promise<string> | undefined;

/**
 * Compares a password to a stored hash.
 * If there is no hash (unknown email, or a Google-only account), it still
 * runs one bcrypt compare against a dummy hash, so response time does not
 * reveal whether the email exists.
 */
export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  if (hash) return bcrypt.compare(password, hash);
  dummyHash ??= bcrypt.hash("century-timing-guard", BCRYPT_COST);
  await bcrypt.compare(password, await dummyHash);
  return false;
}
