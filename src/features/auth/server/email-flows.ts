import "server-only";
import { sendEmail } from "@/lib/email/mailer";
import { passwordResetEmail, verifyEmailEmail } from "@/lib/email/templates";
import { appUrl } from "@/lib/env";
import {
  consumeToken,
  createToken,
  deleteTokensForUser,
} from "@/lib/repositories/tokens.repository";
import {
  findUserByEmail,
  getUserProfile,
  markEmailVerified,
  setPasswordFromReset,
} from "@/lib/repositories/users.repository";
import { hashPassword } from "./password";

export const RESET_TTL_MS = 30 * 60 * 1000;
export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

function link(path: string, token: string): string {
  return `${appUrl()}${path}?token=${encodeURIComponent(token)}`;
}

/**
 * Emails a reset link if an account uses this address. Does nothing
 * otherwise. Callers must give the same answer either way, so the form
 * can't be used to find out who has an account.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  const user = await findUserByEmail(email);
  if (!user) return;
  const token = await createToken(user.id, "reset", RESET_TTL_MS);
  await sendEmail(passwordResetEmail(user.email, user.name, link("/reset-password", token)));
}

/** Emails a confirmation link to a user who hasn't confirmed their address yet. */
export async function sendVerification(userId: string): Promise<void> {
  const user = await getUserProfile(userId);
  if (!user || user.emailVerified) return;
  const token = await createToken(user.id, "verify", VERIFY_TTL_MS);
  await sendEmail(verifyEmailEmail(user.email, user.name, link("/verify-email", token)));
}

/**
 * Uses a reset link to set a new password. The link works once. All other
 * links for this user stop working, and sessions from before now end.
 */
export async function resetPassword(token: string, newPassword: string): Promise<boolean> {
  const userId = await consumeToken(token, "reset");
  if (!userId) return false;
  const saved = await setPasswordFromReset(userId, await hashPassword(newPassword));
  await deleteTokensForUser(userId);
  return saved;
}

/** Uses a confirmation link. Returns false if it's unknown, used or expired. */
export async function verifyEmail(token: string): Promise<boolean> {
  const userId = await consumeToken(token, "verify");
  return userId ? markEmailVerified(userId) : false;
}
