import { signOut } from "@/auth";

/**
 * Clears the session cookie and sends you to sign in.
 *
 * Used when a session is no longer valid (account deleted, or the password
 * was changed since). It replaces Auth.js's own sign-out page, which is
 * unstyled and blocked by our Content-Security-Policy.
 *
 * It's a GET so a server redirect can reach it. The worst another site could
 * do with it is sign you out, which is harmless.
 */
export async function GET(): Promise<Response> {
  await signOut({ redirectTo: "/sign-in?ended=1" });
  // signOut redirects; this line is never reached.
  return new Response(null, { status: 204 });
}
