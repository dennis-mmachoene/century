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

/** Returns the signed-in user's id, or null. */
export async function getSessionUserId(): Promise<string | null> {
  // Marks this as per-request work, so Next.js never tries to prerender it
  // (Auth.js uses random values internally, which can't be prerendered).
  await connection();
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Returns the signed-in user's id, or sends them to sign in. */
export async function requireUserId(): Promise<string> {
  const userId = await getSessionUserId();
  if (!userId) redirect("/sign-in");
  return userId;
}

/**
 * Loads the signed-in user's profile. If the session points at a user that
 * no longer exists (for example, a deleted account), it signs them out.
 */
export async function requireUser(): Promise<UserProfile> {
  const userId = await requireUserId();
  const user = await getUserProfile(userId);
  if (!user) redirect("/api/auth/signout");
  return user;
}
