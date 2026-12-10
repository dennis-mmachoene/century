# Architecture

How Century's code is organised, and how to add a feature without breaking the rules that keep
it secure. Read this before your first change.

## The layers

```
Browser (React client components)
   │  calls
   ▼
Server Actions            src/features/*/actions.ts      "use server"
   │  1. user id from the session (never from input)
   │  2. rate limit   3. strict Zod validation
   ▼
Services                  src/features/*/service.ts      business rules
   ▼
Repositories              src/lib/repositories/*.ts      the ONLY code that queries MongoDB
   ▼
DB client                 src/lib/db/*                    one cached client, typed collections, indexes

Pages (server components) src/app/**/page.tsx
   └─ loaders             src/features/*/loader.ts       read data for a page, via repositories
```

**Rules:**

1. **UI never touches the database.** Components call Server Actions (writes) or receive data
   from loaders (reads). Only `src/lib/repositories` imports `src/lib/db`, with two exceptions:
   `src/auth.ts` hands the shared client to the Auth.js adapter, and `/api/health` pings it.
2. **The user id comes from the session.** In actions and route handlers use
   `getActiveUserId()` (it also rejects deleted accounts and sessions from before a password
   reset). In pages use `getCurrentUser()`. Both live in `src/features/auth/server`. Never accept
   a `userId` in input.
3. **Every repository function takes `userId` and puts it in the query filter.**
4. **Every action validates input with a `.strict()` Zod schema** in the feature's `schemas.ts`,
   and returns `ActionResult` (`src/lib/action-result.ts`) with a friendly message.
5. **Pure logic lives in `src/lib`** with unit tests: `stats` (streaks, averages),
   `time/local-date` (day boundaries), `design/over-target` (ring maths).
6. **Server-only modules import `"server-only"`**, so they can never end up in the browser.

## Folders

| Path                            | What lives there                                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app`                       | Routes. `(app)` = signed-in pages; `(auth)` = sign-in, sign-up, forgot and reset password; `(legal)` = privacy and terms; `api/export`, `api/health`, `verify-email`, `sign-out`. |
| `src/proxy.ts`                  | Runs before every request: CSP nonce + route protection (Next.js 16's "middleware").                                                                                              |
| `src/auth.ts`                   | Auth.js config (credentials + Google, JWT sessions, MongoDB adapter).                                                                                                             |
| `src/features/<name>`           | Everything for one feature: `components/`, `actions.ts`, `service.ts`, `schemas.ts`, `loader.ts`, `types.ts`.                                                                     |
| `src/components/ui`             | Reusable, themed building blocks (Button, Card, ProgressRing, Modal...). See DESIGN.md.                                                                                           |
| `src/lib/db`                    | Mongo client, typed collections, index setup, id helper.                                                                                                                          |
| `src/lib/repositories`          | Database access, one file per collection.                                                                                                                                         |
| `src/lib/security`              | Rate limiting and security headers.                                                                                                                                               |
| `src/lib/email`                 | Nodemailer (SMTP) sender and the two email templates.                                                                                                                             |
| `src/lib/client`                | Browser helpers: `callAction` (never throws, with a timeout), set ids, keeping form values.                                                                                       |
| `src/lib/log.ts`                | Structured error logs with a request id. Never logs personal data.                                                                                                                |
| `src/lib/stats`, `src/lib/time` | Pure, tested logic.                                                                                                                                                               |
| `src/lib/env.ts`                | Zod-validated environment variables (fail fast at boot).                                                                                                                          |
| `tests/unit`                    | Vitest unit tests (pure logic, services with mocked repositories).                                                                                                                |
| `tests/integration`             | Repository tests on a real MongoDB (run when `MONGODB_TEST_URI` is set).                                                                                                          |
| `tests/e2e`                     | Playwright tests against a production build, including axe.                                                                                                                       |
| `tests/fixtures`                | Sample data for tests.                                                                                                                                                            |
| `public/sw.js`                  | Service worker: serves `offline.html` when a page can't load. Caches nothing else.                                                                                                |
| `scripts/seed.mjs`              | Dev-only sample data.                                                                                                                                                             |

## Data model

- `users`: Auth.js fields + `passwordHash?`, `timezone` (IANA), `timezoneConfirmed`,
  `dailyTarget`, `targetHistory` (`[{ from, target }]`, so each past day keeps its own target),
  `passwordChangedAt?`, `createdAt`.
- `accounts`: Auth.js linked OAuth accounts (Google): provider and account id only, no tokens.
- `sets`: `{ _id, userId, reps, localDate: "YYYY-MM-DD", createdAt, deletedAt? }`.
  - `_id` is chosen by the browser when you tap, so a retried save can't create a duplicate.
  - `localDate` is computed **on the server** from the user's timezone **when the set is
    written**, so changing timezone never moves old sets. All daily maths uses `localDate`.
  - `deletedAt` marks a deleted set. "Undo" clears it; a TTL index removes it after 24 hours.
- `auth_tokens`: single-use email links `{ userId, purpose: "reset" | "verify", tokenHash,
expiresAt }`. Only the hash is stored; a TTL index removes expired ones.

Daily totals come from an aggregation in `findDailyTotals`. If that ever gets slow, a
`dailySummaries` collection can replace it inside the repository: callers won't change.

## How to add a feature

The data export is a small, complete example to copy:

1. **Folder:** `src/features/export/`.
2. **Read data** through repositories (`findAllSets(userId)` in `sets.repository.ts`), always
   filtering by `userId`.
3. **Pure logic** in `build.ts` turns records into JSON or CSV, with a unit test
   (`tests/unit/export.test.ts`).
4. **Entry point:**
   - A download is a Route Handler (`src/app/api/export/route.ts`): `getActiveUserId()`, 401 if
     missing, `rateLimit("write", userId)`, then build the file.
   - A change is a Server Action in `actions.ts` with a strict schema.
5. **UI:** the "Your data" section in Settings.
6. **Tests:** unit tests for pure logic; a repository test in `tests/integration` for new
   queries; an e2e step if it's part of a main flow.

The same pattern fits the ideas already planned for:

- **Other exercises / workout types:** add an `exercise` field to `sets` (default `"push-up"`)
  and to the repository filters; the stats functions already work on any `DayTotal[]`.
- **Weekly goals / progressive plans (10 → 100):** the stats already take a per-day target
  function (`targetResolver`), so a plan only needs to produce that function.
- **Reminders / notifications:** a scheduled job (e.g. Vercel Cron) calling a Route Handler with
  a secret. Email reminders can reuse `src/lib/email`; Web Push would extend `public/sw.js`.
- **Charts:** loaders already return `DayTotal[]`; add a chart component in `src/components/ui`
  using the colour tokens.

## Pages render per request

The strict CSP uses a fresh nonce per request, so every page is dynamic (Cache Components / PPR
are off). Read the session behind a `<Suspense>` boundary with a skeleton fallback, like the
existing pages do.
