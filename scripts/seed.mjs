#!/usr/bin/env node
/**
 * Seed 60 days of realistic push-up history for ONE existing account.
 * Local development only.
 *
 * Usage (after signing up in the app with that email):
 *   npm run seed -- you@example.com --yes
 *
 * What it does:
 * - Finds the user by email (it never creates users).
 * - Deletes that user's sets from the 60 days BEFORE today, then inserts new
 *   ones: 3 to 8 sets a day, mostly 5 to 20 reps, about 1 rest day in 10, and
 *   a gentle upward trend so the stats and heatmap look lived-in.
 * - Never touches today, so your real logging today is safe.
 *
 * Safety: refuses to run when NODE_ENV or VERCEL_ENV is "production", when
 * the database isn't clearly a dev one (override with SEED_ALLOW_REMOTE=1),
 * and without the --yes flag.
 */
import { MongoClient } from "mongodb";

const DAYS = 60;

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

// ---- Safety checks -------------------------------------------------------
if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
  fail("Refusing to seed: this looks like a production environment.");
}
const args = process.argv.slice(2);
const email = args
  .find((a) => !a.startsWith("--"))
  ?.trim()
  .toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  fail("Usage: npm run seed -- you@example.com --yes");
}
if (!args.includes("--yes")) {
  fail(`This replaces the last ${DAYS} days of sets (not today) for ${email}. Re-run with --yes.`);
}
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "century";
if (!uri) fail("MONGODB_URI is not set. Run with: npm run seed (it loads .env.local).");
if (!/(dev|test|local|seed)/i.test(dbName) && !/localhost|127\.0\.0\.1/.test(uri)) {
  if (process.env.SEED_ALLOW_REMOTE !== "1") {
    fail(
      `Database "${dbName}" doesn't look like a dev database. ` +
        "Use a separate dev database (e.g. MONGODB_DB=century-dev), or set SEED_ALLOW_REMOTE=1 if you're sure.",
    );
  }
}

// ---- Date helpers (same rules as the app: local dates in the user's timezone) ----
function localDateOf(instant, timeZone) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (t) => p.find((x) => x.type === t).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
function addDays(localDate, n) {
  const d = new Date(`${localDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** The UTC instant for a wall-clock time on a local date in a timezone. */
function instantAt(localDate, hour, minute, timeZone) {
  const guess = new Date(
    `${localDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`,
  );
  const offsetPart = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(guess)
    .find((x) => x.type === "timeZoneName").value; // e.g. "GMT+02:00"
  const m = offsetPart.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  const offsetMin = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] || 0)) : 0;
  return new Date(guess.getTime() - offsetMin * 60_000);
}

// Small seeded random generator, so re-running gives the same history.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Seed ------------------------------------------------------------------
const client = new MongoClient(uri, { appName: "century-seed", serverSelectionTimeoutMS: 8000 });
try {
  await client.connect();
  const db = client.db(dbName);
  const user = await db.collection("users").findOne({ email });
  if (!user) fail(`No user with email ${email}. Sign up in the app first, then run this again.`);

  const tz = user.timezone || "UTC";
  const target = user.dailyTarget || 100;
  const today = localDateOf(new Date(), tz);
  const from = addDays(today, -DAYS);
  const rand = rng([...email].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));

  const docs = [];
  for (let i = 0; i < DAYS; i++) {
    const localDate = addDays(from, i);
    if (rand() < 0.1) continue; // rest day
    // Ramp from about 55% of target up to about 110% over the 60 days.
    const goal = Math.round(target * (0.55 + (0.55 * i) / DAYS) * (0.8 + rand() * 0.4));
    let total = 0;
    let hour = 6 + Math.floor(rand() * 3);
    while (total < goal && hour < 22) {
      const reps = Math.min(goal - total, 5 + Math.round(rand() * 15));
      if (reps <= 0) break;
      docs.push({
        userId: user._id,
        reps,
        localDate,
        createdAt: instantAt(localDate, hour, Math.floor(rand() * 60), tz),
      });
      total += reps;
      hour += 1 + Math.floor(rand() * 3);
    }
  }

  const removed = await db
    .collection("sets")
    .deleteMany({ userId: user._id, localDate: { $gte: from, $lt: today } });
  if (docs.length) await db.collection("sets").insertMany(docs);
  console.log(
    `✔ Seeded ${docs.length} sets over ${DAYS} days for ${email} (timezone ${tz}). ` +
      `Replaced ${removed.deletedCount} old sets. Today was left untouched.`,
  );
} catch (err) {
  fail(`Seeding failed: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  await client.close();
}
