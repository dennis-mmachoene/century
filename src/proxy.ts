import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { buildCsp, createNonce } from "@/lib/security/headers";

/**
 * Proxy (Next.js 16's new name for middleware) runs before every matched request.
 *
 * It does two jobs:
 * 1. Security: a fresh nonce and Content-Security-Policy for every request.
 *    Next.js reads the nonce from the request's CSP header and adds it to its
 *    own scripts automatically; the layout passes it to the theme script.
 * 2. Route protection:
 * - Signed-out visitors can only reach the public pages listed below.
 * - Signed-in users are sent from the landing and sign-in pages to the dashboard.
 *
 * This is a first gate, not the only one. Every Server Action, Route Handler
 * and data read checks the session again on the server.
 */

const PUBLIC_PATHS = new Set([
  "/",
  "/sign-in",
  "/sign-up",
  "/sign-out",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/privacy",
  "/terms",
  "/api/health",
]);
/** Pages that make no sense once signed in. (Reset and verify links still work.) */
const SIGNED_OUT_ONLY = new Set(["/", "/sign-in", "/sign-up", "/forgot-password"]);

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || pathname.startsWith("/api/auth/");
}

// With a lazily built config (see src/auth.ts), Auth.js returns the wrapped
// handler as a promise. Promise.resolve() handles both shapes safely.
const protectReady = Promise.resolve(
  auth((req) => {
    const nonce = createNonce();
    const csp = buildCsp(nonce);
    const withCsp = <R extends NextResponse>(res: R): R => {
      res.headers.set("Content-Security-Policy", csp);
      return res;
    };
    const { pathname, search } = req.nextUrl;
    const signedIn = Boolean(req.auth?.user?.id);

    if (signedIn && SIGNED_OUT_ONLY.has(pathname)) {
      return withCsp(NextResponse.redirect(new URL("/dashboard", req.nextUrl)));
    }

    // Server Action calls carry a "next-action" header. They check the session
    // themselves and answer "unauthorized", which the page handles (it keeps
    // unsaved sets and sends you to sign in). A redirect here would hide that.
    const isServerAction = req.method === "POST" && req.headers.has("next-action");

    if (!signedIn && !isPublic(pathname) && !isServerAction) {
      if (pathname.startsWith("/api/")) {
        return withCsp(NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 }));
      }
      const url = new URL("/sign-in", req.nextUrl);
      // Relative path only, so it can't be abused as an open redirect.
      url.searchParams.set("callbackUrl", `${pathname}${search}`);
      return withCsp(NextResponse.redirect(url));
    }

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-nonce", nonce);
    // One id per request, shown in error logs (Vercel's own id when available).
    requestHeaders.set("x-request-id", req.headers.get("x-vercel-id") ?? crypto.randomUUID());
    requestHeaders.set("Content-Security-Policy", csp);
    return withCsp(NextResponse.next({ request: { headers: requestHeaders } }));
  }),
);

// Next.js 16 requires a plain function export named `proxy`.
// `protect` reads the encrypted session cookie only; it never touches the database.
export async function proxy(request: NextRequest) {
  const protect = await protectReady;
  return protect(request, { params: Promise.resolve({}) });
}

export const config = {
  // Skip Next internals and static files (anything with a file extension).
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
