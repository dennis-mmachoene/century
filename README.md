<div align="center">

<img src="public/icons/icon-192.png" alt="Century logo" width="96" height="96" />

# Century

**Log every set. Watch the ring close.**

A calm, fast and secure tracker for reaching **100 push-ups a day**: tap after each set,
see what's left, and build a streak.

[![CI](https://img.shields.io/github/actions/workflow/status/dennis-mmachoene/century/ci.yml?branch=main&style=flat-square&label=CI&logo=githubactions&logoColor=white)](https://github.com/dennis-mmachoene/century/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Auth.js](https://img.shields.io/badge/Auth.js-v5-7C3AED?style=flat-square)](https://authjs.dev)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com)

[![Zod](https://img.shields.io/badge/Validation-Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)](https://zod.dev)
[![Vitest](https://img.shields.io/badge/Unit_tests-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev)
[![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?style=flat-square)](https://playwright.dev)
[![CSP](https://img.shields.io/badge/CSP-strict_nonce-FF5A1F?style=flat-square)](SECURITY.md)
[![Accessibility](https://img.shields.io/badge/a11y-WCAG_2.2_AA_%28axe%29-B6F23C?style=flat-square&labelColor=16130F)](#accessibility)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white)](#features)

<img src="docs/images/dashboard-light.png" alt="Century dashboard in light mode: a lime activity ring at 135 of 100, week rings, stat tiles and today's sets" width="100%" />

</div>

---

## Features

- **One-tap logging.** Quick-add +5, +10, +15, +20 or any custom amount. Every set is saved on
  its own with a time, and the screen updates instantly (with rollback if a save fails).
- **The ring.** An activity ring that fills orange to yellow, turns green at your target, and
  keeps going round past 100%: the green deepens and the ring thickens the further you go.
- **Undo, edit, delete.** Undo straight from the toast; edit or delete any set (with a confirm step).
- **Streaks and stats.** Current and longest streak, days hit, 7- and 30-day averages, best day and
  lifetime total, all computed in the user's own timezone.
- **History.** A calendar heatmap coloured by volume, a month switcher and the last 14 days.
- **Settings.** Display name, daily target, timezone (auto-detected), light/dark theme, and full
  account deletion that erases every record.
- **Celebration.** Confetti the first time you hit your target each day (a gentle glow instead if
  you prefer reduced motion).
- **Installable.** Add it to your phone's home screen; it opens straight to today.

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

User ids come only from the server session; every query is scoped to the owner. All input is
validated with strict Zod schemas. Sign-in and writes are rate limited. A strict, nonce-based
Content-Security-Policy, HSTS and frame blocking protect every page. Details in
[SECURITY.md](SECURITY.md).

## Accessibility

Keyboard navigation with a skip link and visible focus rings, screen-reader announcements for
progress, and AA contrast in both themes. Every page (and the delete dialog) passes an
[axe](https://github.com/dequelabs/axe-core) WCAG 2.2 AA audit at phone and desktop sizes.

## Docs

| File                               | What's in it                                         |
| ---------------------------------- | ---------------------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is organised and how to add a feature.  |
| [SECURITY.md](SECURITY.md)         | Threat model, protections and deliberate trade-offs. |
| [DESIGN.md](DESIGN.md)             | Colours, type, components and motion rules.          |

---

## 1. Run it locally

You need **Node.js 22** (see `.nvmrc`) and a MongoDB database (Atlas free tier is fine, see
section 2).

```bash
npm install
cp .env.example .env.local    # then fill it in (section 4)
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
`sets {userId, localDate}`, `sets {userId, createdAt}`, and account lookups).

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

## 4. Environment variables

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

Never commit `.env.local`. It is git-ignored.

---

## 5. Scripts

| Command                       | What it does                                                      |
| ----------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                 | Start the dev server.                                             |
| `npm run build` / `npm start` | Production build / run it.                                        |
| `npm run check`               | Typecheck, lint and unit tests in one go.                         |
| `npm test`                    | Unit tests (Vitest): stats, day boundaries, validation, security. |
| `npm run test:e2e`            | End-to-end tests (Playwright). See below.                         |
| `npm run format`              | Format everything with Prettier.                                  |
| `npm run seed -- EMAIL --yes` | Seed 60 days of sample sets for one account (dev only).           |

### Running the end-to-end tests

They sign up a throwaway account, log sets, undo, delete, reload and finally delete the account.
They need a MongoDB the dev server can reach. The easiest is a local one:

```bash
docker run -d --name century-mongo -p 27017:27017 mongo:7
npx playwright install chromium

export MONGODB_URI=mongodb://localhost:27017
export MONGODB_DB=century-e2e
export AUTH_URL=http://localhost:3100
export AUTH_SECRET="$(openssl rand -base64 32)"
npm run test:e2e
```

CI (`.github/workflows/ci.yml`) runs `npm audit`, typecheck, lint, format check, unit tests and a
build on every push and pull request, then the end-to-end tests against a MongoDB service container.

---

## 6. Deploy to Vercel

1. Push the repo to GitHub, then **Vercel → Add New → Project → Import** it. Vercel detects Next.js.
2. **Settings → Environment Variables** (Production, and Preview if you use previews):
   `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, `UPSTASH_REDIS_REST_URL`,
   `UPSTASH_REDIS_REST_TOKEN`, and the two Google values if you use Google. Don't set `AUTH_URL`.
   Use a **different** `AUTH_SECRET` from your local one.
3. **Upstash:** create a Redis database at [console.upstash.com](https://console.upstash.com)
   (or via Vercel's Marketplace) and copy its REST URL and token. Production refuses to start
   without them, because rate limiting must work across all server instances.
4. **Atlas network access:** see section 2, step 3.
5. **Google:** add your production origin and `https://YOUR-DOMAIN/api/auth/callback/google`.
6. Deploy. Then check:
   - Sign up, log a set, reload: it's still there.
   - Response headers include `Content-Security-Policy`, `Strict-Transport-Security`,
     `X-Frame-Options: DENY` (DevTools → Network → the page → Headers).
   - On your phone, "Add to Home Screen" installs Century as an app.

Every page is rendered per request on purpose (the strict CSP needs a fresh nonce each time).
See [SECURITY.md](SECURITY.md).
