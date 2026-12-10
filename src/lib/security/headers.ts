/**
 * Security headers.
 *
 * - `buildCsp(nonce)` makes the per-request Content-Security-Policy. It is
 *   set in `src/proxy.ts`, because a fresh nonce is needed on every request.
 * - `STATIC_SECURITY_HEADERS` never change and are set in `next.config.ts`.
 *
 * The CSP allows scripts only from this site or with the request's nonce
 * ('strict-dynamic' lets those scripts load Next.js chunks). No inline
 * scripts without a nonce, no eval in production, no framing, no plugins.
 */

const isDev = process.env.NODE_ENV !== "production";

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function buildCsp(nonce: string): string {
  const directives: string[] = [
    "default-src 'self'",
    // Dev needs eval for React's debugging tools and fast refresh.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // <style> tags need the nonce (dev hot reload injects styles, so it's relaxed there).
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    // style="" attributes (ring geometry, animations) can't carry a nonce.
    // They can't run code, so allowing them is a widely accepted trade-off.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    // Google sign-in: the form posts here, then redirects to Google.
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    "worker-src 'self'",
  ];
  if (!isDev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export const STATIC_SECURITY_HEADERS: { key: string; value: string }[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), interest-cohort=()",
  },
  // Legacy twin of frame-ancestors 'none' for old browsers.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  // Two years, all subdomains. Browsers ignore it on plain http (localhost).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];
