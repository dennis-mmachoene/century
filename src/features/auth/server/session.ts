import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getUserProfile, type UserProfile } from "@/lib/repositories/users.repository";

/**
 * Data Access Layer for "who is signed in".
 *
 * The user id ALWAYS comes from the server-side session, never from the
 * client. Every Server Action and data read starts with one of these.
 */

/** Where stale sessions go: clears the cookie, then shows the landing page. */
export const SIGN_OUT_PATH = "/sign-out";

export interface SessionInfo {
  userId: string;
  /** When this sign-in happened (seconds since 1970), if known. */
  authTime: number | null;
}

export async function getSession(): Promise<SessionInfo | null> {
  // Marks this as per-request work, so Next.js never tries to prerender it
  // (Auth.js uses random values internally, which can't be prerendered).
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  return userId ? { userId, authTime: session.authTime ?? null } : null;
}

export async function getSessionUserId(): Promise<string | null> {
  return (await getSession())?.userId ?? null;
}

/**
 * True if the session started before the last password change (for example
 * after a reset). Such sessions are no longer accepted.
 */
export function isSessionRevoked(session: SessionInfo, user: UserProfile): boolean {
  if (!user.passwordChangedAt) return false;
  if (session.authTime === null) return true;
  return session.authTime * 1000 < user.passwordChangedAt.getTime();
}

/**
 * Loads the signed-in user's profile. If the account no longer exists, or the
 * password was changed after this session started, it signs them out.
 */
export async function requireUser(): Promise<UserProfile> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const user = await getUserProfile(session.userId);
  if (!user || isSessionRevoked(session, user)) redirect(SIGN_OUT_PATH);
  return user;
}

/**
 * For Server Actions: the session's user id, only if the account still exists
 * and the session hasn't been revoked by a password change. Otherwise null,
 * which actions report as "signed out".
 */
export async function getActiveUserId(): Promise<string | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await getUserProfile(session.userId);
  return user && !isSessionRevoked(session, user) ? session.userId : null;
}

/** True if this session's sign-in happened within the last `seconds`. */
export function signedInWithin(session: SessionInfo | null, seconds: number): boolean {
  if (!session?.authTime) return false;
  return Date.now() / 1000 - session.authTime <= seconds;
}
