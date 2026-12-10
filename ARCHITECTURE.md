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
   from loaders (reads). Only `src/lib/repositories` imports `src/lib/db`.
2. **The user id comes from the session.** Use `getSessionUserId()` / `requireUser()` /
   `getCurrentUser()` from `src/features/auth/server`. Never accept a `userId` in input.
3. **Every repository function takes `userId` and puts it in the query filter.**
4. **Every action validates input with a `.strict()` Zod schema** in the feature's `schemas.ts`,
   and returns `ActionResult` (`src/lib/action-result.ts`) with a friendly message.
5. **Pure logic lives in `src/lib`** with unit tests: `stats` (streaks, averages),
   `time/local-date` (day boundaries), `design/over-target` (ring maths).
6. **Server-only modules import `"server-only"`**, so they can never end up in the browser.

## Folders

| Path                            | What lives there                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/app`                       | Routes. `(app)` = signed-in pages with the shared header; `(auth)` = sign-in/up.                              |
| `src/proxy.ts`                  | Runs before every request: CSP nonce + route protection (Next.js 16's "middleware").                          |
| `src/auth.ts`                   | Auth.js config (credentials + Google, JWT sessions, MongoDB adapter).                                         |
| `src/features/<name>`           | Everything for one feature: `components/`, `actions.ts`, `service.ts`, `schemas.ts`, `loader.ts`, `types.ts`. |
| `src/components/ui`             | Reusable, themed building blocks (Button, Card, ProgressRing, Modal...). See DESIGN.md.                       |
| `src/lib/db`                    | Mongo client, typed collections, index setup, id helper.                                                      |
| `src/lib/repositories`          | Database access, one file per collection.                                                                     |
| `src/lib/security`              | Rate limiting and security headers.                                                                           |
| `src/lib/stats`, `src/lib/time` | Pure, tested logic.                                                                                           |
| `src/lib/env.ts`                | Zod-validated environment variables (fail fast at boot).                                                      |
| `src/lib/mock`                  | Typed sample data for tests and design previews. Pages never import it.                                       |
| `tests/unit`, `tests/e2e`       | Vitest and Playwright tests.                                                                                  |
| `scripts/seed.mjs`              | Dev-only sample data.                                                                                         |

## Data model

- `users`: Auth.js fields + `passwordHash?`, `timezone` (IANA), `timezoneConfirmed`,
  `dailyTarget`, `createdAt`.
- `accounts`: Auth.js linked OAuth accounts (Google).
- `sets`: `{ _id, userId, reps, localDate: "YYYY-MM-DD", createdAt }`.
  `localDate` is computed **on the server** from the user's timezone **when the set is written**,
  so changing timezone never moves old sets. All daily maths uses `localDate`.

Daily totals come from an aggregation in `findDailyTotals`. If that ever gets slow, a
`dailySummaries` collection can replace it inside the repository: callers won't change.

## How to add a feature (example: CSV export)

1. **Folder:** `src/features/export/`.
2. **Read data** through a repository. Add a function to `src/lib/repositories/sets.repository.ts`
   (e.g. `findAllSets(userId)`), filtering by `userId`.
3. **Service:** `service.ts` turns records into CSV. Keep it pure where you can, and unit-test it.
4. **Entry point:**
   - A download is a Route Handler, `src/app/api/export/route.ts`: get the user with
     `getSessionUserId()`, return 401 if missing, apply `rateLimit("write", userId)`.
   - A change is a Server Action in `actions.ts` with a strict schema.
5. **UI:** a button on the Settings page using `Button` from `src/components/ui`.
6. **Tests:** a unit test for the service, and an e2e step if it's part of the core flow.

The same pattern fits the ideas already planned for:

- **Other exercises / workout types:** add an `exercise` field to `sets` (default `"push-up"`)
  and to the repository filters; the stats functions already work on any `DayTotal[]`.
- **Weekly goals / progressive plans (10 → 100):** store a plan on the user; compute "today's
  target" in a pure `lib` function and pass it where `dailyTarget` is used today.
- **Reminders / notifications:** a scheduled job (e.g. Vercel Cron) calling a Route Handler with
  a secret; Web Push needs a service worker, so add it with a `worker-src 'self'` CSP in mind.
- **Charts:** loaders already return `DayTotal[]`; add a chart component in `src/components/ui`
  using the colour tokens.

## Pages render per request

The strict CSP uses a fresh nonce per request, so every page is dynamic (Cache Components / PPR
are off). Read the session behind a `<Suspense>` boundary with a skeleton fallback, like the
existing pages do.
