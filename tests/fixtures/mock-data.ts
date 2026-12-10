/**
 * Deterministic sample data in the same shapes the real loaders return.
 * Used by unit tests only.
 *
 * Output is deterministic for a given user and day (seeded), so server and
 * client render the same thing and the page doesn't jump on reload.
 */
import type { DashboardData, DayTotal, DaySummary, LoggedSet } from "@/features/dashboard/types";
import type { HistoryData } from "@/features/history/types";
import { addDays, localDateOf } from "@/lib/time/local-date";

export { addDays, localDateOf };

// ---------- helpers ----------

/** Small seeded PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function hourIn(instant: Date, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(
      instant,
    ),
  );
}

// ---------- shared day totals ----------

/** How many days of history the mock account has. */
const HISTORY_DAYS = 75;

/**
 * Total for one past day. Seeded by user and date only, so the dashboard and
 * the History page always agree on the same day.
 */
function mockDayTotal(userId: string, localDate: string, target: number): number {
  const r = rng(hash(`${userId}:${localDate}`));
  const roll = r();
  if (roll < 0.1) return 0; // rest day
  if (roll < 0.68) return target + Math.round(r() * 30); // hit
  return Math.round(target * 0.35 + r() * target * 0.6); // partial
}

function pastDays(userId: string, today: string, target: number, count: number): DaySummary[] {
  const days: DaySummary[] = [];
  for (let i = count; i >= 1; i--) {
    const localDate = addDays(today, -i);
    days.push({ localDate, total: mockDayTotal(userId, localDate, target), target });
  }
  return days;
}

// ---------- dashboard ----------

const SET_SIZES = [5, 8, 10, 10, 10, 12, 15];

/** Today's sets: one roughly every 80 minutes since 7am, up to now. */
function mockTodaySets(userId: string, today: string, now: Date, timezone: string): LoggedSet[] {
  const rand = rng(hash(`${userId}:${today}:sets`));
  const sets: LoggedSet[] = [];
  const hour = hourIn(now, timezone);
  const count = Math.max(0, Math.min(6, Math.floor((hour - 7) / 1.5)));
  for (let i = 0; i < count; i++) {
    const minutesAgo = (count - i) * 80 + Math.round(rand() * 20);
    sets.push({
      id: `mock-${today}-${i}`,
      reps: SET_SIZES[Math.floor(rand() * SET_SIZES.length)] ?? 10,
      createdAt: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
    });
  }
  return sets;
}

export function getMockDashboard(input: {
  userId: string;
  name: string;
  target: number;
  timezone: string;
  now?: Date;
}): DashboardData {
  const now = input.now ?? new Date();
  const today = localDateOf(now, input.timezone);
  const all = pastDays(input.userId, today, input.target, HISTORY_DAYS);
  const previousDays = all.slice(-29);

  const best = all.reduce<DayTotal | null>((b, d) => (!b || d.total > b.total ? d : b), null);
  let streak = 0;
  for (let i = all.length - 1; i >= 0; i--) {
    if ((all[i]?.total ?? 0) >= input.target) streak++;
    else break;
  }

  return {
    userId: input.userId,
    firstName: input.name.trim().split(/\s+/)[0] ?? input.name,
    target: input.target,
    timezone: input.timezone,
    timezoneConfirmed: true,
    todayLocalDate: today,
    todaySets: mockTodaySets(input.userId, today, now, input.timezone),
    todayTruncated: false,
    previousDays,
    firstLocalDate: all.find((d) => d.total > 0)?.localDate ?? null,
    lifetimeBeforeToday: all.reduce((s, d) => s + d.total, 0),
    bestDayBeforeToday: best,
    daysHitBeforeToday: all.filter((d) => d.total >= input.target).length,
    streakBeforeToday: streak,
  };
}

// ---------- history ----------

export function getMockHistory(input: {
  userId: string;
  target: number;
  timezone: string;
  now?: Date;
  /** Pretend the account is brand new (for the empty state). */
  empty?: boolean;
}): HistoryData {
  const now = input.now ?? new Date();
  const today = localDateOf(now, input.timezone);
  if (input.empty) {
    return {
      currentTarget: input.target,
      timezone: input.timezone,
      todayLocalDate: today,
      days: [],
    };
  }
  const todayTotal = mockTodaySets(input.userId, today, now, input.timezone).reduce(
    (s, x) => s + x.reps,
    0,
  );
  return {
    currentTarget: input.target,
    timezone: input.timezone,
    todayLocalDate: today,
    days: [
      ...pastDays(input.userId, today, input.target, HISTORY_DAYS),
      { localDate: today, total: todayTotal, target: input.target },
    ],
  };
}
