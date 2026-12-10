<div align="center">

<img src="public/icons/icon-192.png" alt="Century logo" width="96" height="96" />

# Century

**by Open Air**

**Log every set. Watch the ring close.**

A calm, fast and secure tracker for reaching **100 push-ups a day**: tap after each set,
see what's left, and build a streak.

[![CI](https://img.shields.io/github/actions/workflow/status/dennis-mmachoene/century/ci.yml?branch=main&style=flat-square&label=CI&logo=githubactions&logoColor=white)](https://github.com/dennis-mmachoene/century/actions/workflows/ci.yml)

<img src="docs/images/dashboard-light.png" alt="Century dashboard in light mode: a lime activity ring at 135 of 100, week rings, stat tiles and today's sets" width="100%" />

</div>

---

## Features

- **One-tap logging.** Quick-add +5, +10, +15, +20 or any custom amount. Every set is saved on
  its own with a time, and the screen updates instantly (with rollback if a save fails).
- **The ring.** An activity ring that fills orange to yellow, turns green at your target, and
  keeps going round past 100%: the green deepens and the ring thickens the further you go.
- **Undo, edit, delete.** Undo straight from the toast; edit or delete any set (with a confirm
  step). A deleted set can be brought back for 24 hours.
- **Never loses a tap.** Each set gets its id the moment you tap, so retries after a dropped
  connection can't log it twice. If your session ends, the set is kept and logged after you sign
  back in. When you're offline, logging pauses with a clear message.
- **Streaks and stats.** Current and longest streak, days hit, 7- and 30-day averages, best day and
  lifetime total, all computed in the user's own timezone.
- **History.** A calendar heatmap coloured by volume, a month switcher and the last 14 days.
- **Settings.** Display name, daily target, timezone (auto-detected) and light/dark theme.
  Changing your target never rewrites past days: each day keeps the target it had.
- **Your data.** Download everything as JSON, or your sets as CSV. Delete your account (after
  confirming your password, or signing in with Google again) and every record is erased.
- **Account recovery.** Forgot-password emails with single-use links, and email confirmation.
- **Celebration.** Confetti the first time you hit your target each day (a gentle glow instead if
  you prefer reduced motion).
- **Installable.** Add it to your phone's home screen; it opens straight to today. If there's no
  connection, you get a simple offline page instead of the browser's error.
- **Privacy first.** No analytics, no ads, no tracking. The app has a plain-English privacy notice at `/privacy` and terms at `/terms`.

<table>
  <tr>
    <td width="50%"><img src="docs/images/dashboard-dark.png" alt="Dashboard in dark mode" /></td>
    <td width="50%"><img src="docs/images/history-light.png" alt="History page with a calendar heatmap and the last 14 days" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/landing-light.png" alt="Landing page with a live demo ring" /></td>
    <td width="50%" align="center"><img src="docs/images/dashboard-phone.png" alt="Dashboard on a phone with the quick-add bar at the bottom" width="55%" /></td>
  </tr>
</table>

## Security at a glance

User ids come only from the server session; every query is scoped to the owner (tested against
a real MongoDB in CI). All input is validated with strict Zod schemas. Sign-in, sign-up, emails
and writes are rate limited. Password reset links are single-use, expire in 30 minutes, and end
all older sessions. A strict, nonce-based Content-Security-Policy, HSTS and frame blocking
protect every page. Details in [SECURITY.md](SECURITY.md).

## Accessibility

Keyboard navigation with a skip link and visible focus rings, one screen-reader announcement per
change, toasts that pause while you hover or focus them, and AA contrast in both themes. The
end-to-end tests run [axe](https://github.com/dequelabs/axe-core) (WCAG 2.2 A and AA rules) on
every page, in light and dark, at phone and desktop sizes. Automated checks catch many problems,
not all of them.

## Docs

| File                               | What's in it                                         |
| ---------------------------------- | ---------------------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is organised and how to add a feature.  |
| [SECURITY.md](SECURITY.md)         | Threat model, protections and deliberate trade-offs. |
| [DESIGN.md](DESIGN.md)             | Colours, type, components and motion rules.          |

---

## 1. Run it locally

You need **Node.js 22** (see `.nvmrc`) and a MongoDB database: Atlas free tier (section 2), or a
local one with Docker:

```bash
docker compose up -d          # MongoDB on localhost:27017
```

```bash
npm install
cp .env.example .env.local    # then fill it in (section 5)
npm run dev                   # http://localhost:3000
```

Create an account at `/sign-up`. You land on the dashboard.

If a required setting is missing, the server stops at startup and lists which ones (never their
values).

### Optional: sample history

To see the History page and stats with data, seed 60 days for your own account:

```bash
npm run seed -- you@example.com --yes
```

It refuses to run in production, never creates users, and never touches today. It also refuses
databases that don't look like dev databases, so use a separate one (e.g. `MONGODB_DB=century-dev`
in `.env.local`), or set `SEED_ALLOW_REMOTE=1` if you're sure.

---

## 2. MongoDB Atlas setup

1. Create a free **M0** cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. **Database Access → Add New Database User** (least privilege):
   - Authentication: password. Use a long generated password.
   - Privileges: **Specific privileges → `readWrite` on database `century`** only (add
     `century-dev` too if you use one). Not "Atlas admin", not "read and write to any database".
3. **Network Access → Add IP Address:**
   - For local development: **Add Current IP Address**.
   - For Vercel: Vercel functions use changing IP addresses, so Atlas has to allow
     `0.0.0.0/0` (the official Atlas–Vercel integration adds this for you). Your protection is then
     the strong database password plus TLS (Atlas requires it, and the app refuses to turn it off).
     If you're on a Vercel Pro or Enterprise plan, enable **Static IPs** and allow only those two
     addresses instead.
4. **Connect → Drivers → Node.js:** copy the `mongodb+srv://...` string into `MONGODB_URI`.

Indexes are created automatically on first use (`users.email` unique,
`sets {userId, localDate}`, `sets {userId, createdAt}`, account lookups, and two clean-up
timers: deleted sets after 24 hours, expired email links straight away).

---

## 3. Google sign-in (optional)

1. [Google Cloud Console](https://console.cloud.google.com) → **Google Auth Platform → Clients →
   Create client → Web application**.
2. **Authorized JavaScript origins:** `http://localhost:3000` (and later your production URL).
3. **Authorized redirect URIs:**
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-DOMAIN/api/auth/callback/google` (when you deploy)
4. Copy the Client ID and Secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
5. While the app is in "Testing", add yourself under **Audience → Test users**.

The Google button only appears when both values are set.

---

## 4. Email (password reset and confirmation)

Century sends email with [Nodemailer](https://nodemailer.com) over SMTP, from
**openair.mailer@gmail.com**. To use that Gmail account:

1. Sign in to it and turn on **2-Step Verification** (Google Account → Security).
2. Go to **Google Account → Security → App passwords**, create one named "Century", and copy the
   16-character password.
3. Set `SMTP_USER=openair.mailer@gmail.com` and `SMTP_PASS=<that app password>`.

Gmail allows about 500 emails a day from a normal account, plenty for reset and confirmation
emails. In development, if SMTP isn't set, emails are printed in the terminal instead (so you can
click the links).

---

## 5. Environment variables

All are validated with Zod in `src/lib/env.ts`. Blank values count as "not set".

| Variable                   | Required          | What it is                                                               |
| -------------------------- | ----------------- | ------------------------------------------------------------------------ |
| `MONGODB_URI`              | Yes               | Atlas connection string (`mongodb+srv://...`).                           |
| `MONGODB_DB`               | No (`century`)    | Database name. Use e.g. `century-dev` locally.                           |
| `AUTH_SECRET`              | Yes               | 32+ random characters. Generate with `npx auth secret`. Keep it private. |
| `AUTH_URL`                 | Local only        | `http://localhost:3000`. Not needed on Vercel (detected automatically).  |
| `AUTH_GOOGLE_ID`           | No (pair)         | Google OAuth client ID. Set both Google values or neither.               |
| `AUTH_GOOGLE_SECRET`       | No (pair)         | Google OAuth client secret.                                              |
| `UPSTASH_REDIS_REST_URL`   | **In production** | Upstash Redis REST URL, for rate limiting. Dev falls back to in-memory.  |
| `UPSTASH_REDIS_REST_TOKEN` | **In production** | Upstash Redis REST token.                                                |
| `APP_URL`                  | **In production** | Your site's `https://` address. Used for links in emails.                |
| `SMTP_USER`                | **In production** | Email account that sends mail (e.g. `openair.mailer@gmail.com`).         |
| `SMTP_PASS`                | **In production** | Its app password (section 4).                                            |
| `SMTP_HOST` / `SMTP_PORT`  | No                | Default `smtp.gmail.com` / `465`.                                        |
| `MAIL_FROM`                | No                | Sender shown in emails. Default: `Century by Open Air <SMTP_USER>`.      |
| `PRIVACY_CONTACT_EMAIL`    | No                | Shown on the privacy page for data requests.                             |

Never commit `.env.local`. It is git-ignored.

A production build running on your own computer (`APP_URL=http://localhost:...`) skips the
Upstash, email and https requirements, so you can test it. That never applies on Vercel.

---

## 6. Scripts

| Command                       | What it does                                                              |
| ----------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                 | Start the dev server.                                                     |
| `npm run build` / `npm start` | Production build / run it.                                                |
| `npm run check`               | Typecheck, lint and unit tests in one go.                                 |
| `npm test`                    | Unit tests (Vitest). Database tests run too if `MONGODB_TEST_URI` is set. |
| `npm run test:e2e`            | End-to-end tests (Playwright). See below.                                 |
| `npm run format`              | Format everything with Prettier.                                          |
| `npm run seed -- EMAIL --yes` | Seed 60 days of sample sets for one account (dev only).                   |

### Running the database and end-to-end tests

Both need a MongoDB. The easiest is the local one from `docker compose up -d`.

```bash
# Repository tests on a real database (each run uses and drops its own database)
MONGODB_TEST_URI=mongodb://localhost:27017 npx vitest run tests/integration

# End-to-end: builds for production, starts it, and drives Chrome on desktop and phone sizes
npx playwright install chromium
export MONGODB_URI=mongodb://localhost:27017
export MONGODB_DB=century-e2e
export AUTH_URL=http://localhost:3100
export APP_URL=http://localhost:3100
export AUTH_SECRET="$(openssl rand -base64 32)"
npm run test:e2e              # or E2E_DEV=1 npm run test:e2e to use the dev server
```

The end-to-end tests cover the core flow (sign up, log to 100, undo, delete, account deletion),
offline mode, a session ending mid-tap, Content-Security-Policy violations, and an axe audit of
every page.

CI (`.github/workflows/ci.yml`) runs `npm audit`, typecheck, lint, format check, unit tests and a
build on every push and pull request, reviews new dependencies on pull requests, then runs the
database and end-to-end tests against a MongoDB service container. Dependabot opens weekly
update pull requests.

---

## 7. Deploy to Vercel

1. Push the repo to GitHub, then **Vercel → Add New → Project → Import** it. Vercel detects Next.js.
2. **Settings → Environment Variables** (Production, and Preview if you use previews):
   `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, `UPSTASH_REDIS_REST_URL`,
   `UPSTASH_REDIS_REST_TOKEN`, `APP_URL`, `SMTP_USER`, `SMTP_PASS`, `PRIVACY_CONTACT_EMAIL`, and
   the two Google values if you use Google. Don't set `AUTH_URL`. Use a **different**
   `AUTH_SECRET` from your local one.
3. **Upstash:** create a Redis database at [console.upstash.com](https://console.upstash.com)
   (or via Vercel's Marketplace) and copy its REST URL and token. Production refuses to start
   without them, because rate limiting must work across all server instances.
4. **Atlas network access:** see section 2, step 3.
5. **Google:** add your production origin and `https://YOUR-DOMAIN/api/auth/callback/google`.
6. Deploy. Then check:
   - Sign up, log a set, reload: it's still there.
   - Response headers include `Content-Security-Policy`, `Strict-Transport-Security`,
     `X-Frame-Options: DENY` (DevTools → Network → the page → Headers).
   - "Forgot password?" sends you an email from Century by Open Air.
   - On your phone, "Add to Home Screen" installs Century as an app.
7. Optional: point a free uptime monitor at `https://YOUR-DOMAIN/api/health`. It answers
   `{"ok":true}` when the app can reach the database, and 503 when it can't.

Every page is rendered per request on purpose (the strict CSP needs a fresh nonce each time).
See [SECURITY.md](SECURITY.md).

---

Century is made by **Open Air**.
