# Security

Century stores personal fitness data for signed-in users. This file summarises what we protect,
from whom, and how. Report a vulnerability privately to the maintainer; please don't open a
public issue.

## What we protect

- **Accounts:** email, display name, password hash (bcrypt), linked Google account.
- **Activity data:** every set (reps, time, local date), target and timezone.
- **Sessions:** the encrypted session cookie.

## Threat model (summary)

| Threat                                  | Protection                                                                                                                                                                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reading or changing someone else's data | The user id comes **only** from the server-side session. Every query filters by that id. Edit/delete use `{ _id, userId }`, so a foreign id simply "isn't found". Unit-tested.                                                           |
| NoSQL injection (`{"$ne": null}` etc.)  | Strict Zod schemas on every input (unknown fields rejected; only plain numbers/strings). Ids pass through `toObjectId`, which only accepts 24-char hex. Fixed field names in queries.                                                    |
| Password guessing / credential stuffing | Rate limits per email (5 / 15 min) and per IP (20 / 15 min) on sign-in, per IP on sign-up (5 / hour). Login errors are always the same generic message. Unknown emails still run a bcrypt compare, so timing doesn't reveal accounts.    |
| Account enumeration at sign-up          | "Email taken" returns a deliberately vague message.                                                                                                                                                                                      |
| Weak password storage                   | bcrypt, cost 12. Passwords limited to 72 bytes (bcrypt's real limit) so nothing is silently truncated.                                                                                                                                   |
| CSRF                                    | Server Actions check the `Origin` header (Next.js). Auth.js uses its own CSRF token. Cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` over HTTPS.                                                                                    |
| XSS                                     | React escapes output. Strict nonce-based Content-Security-Policy: scripts only with the per-request nonce (`'strict-dynamic'`), no `eval` in production, `object-src 'none'`, `base-uri 'self'`. Display names reject markup characters. |
| Clickjacking                            | `frame-ancestors 'none'` and `X-Frame-Options: DENY`.                                                                                                                                                                                    |
| Downgrade / sniffing                    | HSTS (2 years, subdomains, preload), `upgrade-insecure-requests`, `X-Content-Type-Options: nosniff`.                                                                                                                                     |
| Write abuse / flooding                  | Per-user rate limit on all writes (60 / min). Reps limited to 1–500 per set, target to 10–1000. "Undo delete" only restores sets from the last 24 hours, so it can't backfill history.                                                   |
| Leaking secrets                         | Secrets only in environment variables, validated at startup, never in client bundles (`server-only` guards). Env errors list names, never values.                                                                                        |
| Leaking internals                       | Actions return typed, friendly messages. No stack traces or database errors reach the browser. Logs contain action names only, no personal data.                                                                                         |
| Database exposure                       | Least-privilege Atlas user (`readWrite` on one database). TLS always on, refused if disabled in production. One cached client per server instance (no connection exhaustion). See README for IP access.                                  |
| Account deletion leaving data behind    | Deleting the account erases all sets, linked Google accounts, stored sessions and the user record, then signs out. Re-running finishes a partial deletion.                                                                               |
| Vulnerable dependencies                 | Exact versions pinned (`save-exact`). `npm audit --audit-level=high` runs in CI. The MongoDB driver is forced to a version without the 2026 SRV-redirect advisory.                                                                       |

## Security headers

Set in `src/lib/security/headers.ts`:

- **Per request (in `src/proxy.ts`):** `Content-Security-Policy` with a fresh nonce.
- **Static (in `next.config.ts`):** `Strict-Transport-Security`, `X-Content-Type-Options`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone,
  geolocation, payment, USB, topics off), `X-Frame-Options: DENY`,
  `Cross-Origin-Opener-Policy: same-origin`. `X-Powered-By` is removed.

### CSP trade-offs (deliberate)

- **No Partial Prerendering.** Nonces need every page rendered per request, so Cache Components /
  PPR are switched off. For a signed-in personal app the cost is small.
- **`style-src-attr 'unsafe-inline'`.** Inline `style="..."` attributes (ring geometry,
  animations) can't carry a nonce. They can't run code. `<style>` elements still need the nonce.
- **Development** adds `'unsafe-eval'` (React dev tools, fast refresh) and inline styles (hot
  reload). Production does not.
- The confetti runs on the main thread rather than in a `blob:` worker, so `worker-src` stays
  `'self'`.

## Known limits

- **Atlas IP access from Vercel** usually has to be `0.0.0.0/0` (dynamic IPs) unless you use
  Vercel Static IPs. The database password and TLS are then the main barrier.
- **JWT sessions** (required for email + password with Auth.js) can't be revoked from the server
  before they expire (30 days). Deleting the account makes every page reject the session, because
  each request re-checks that the user still exists.
- **No email verification or password reset** yet.
- **Rate limits fail closed for sign-in** if Upstash is unreachable (login is refused), and fail
  open for writes (logging still works).
