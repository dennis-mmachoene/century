import { addDays, daysBetween } from "@/lib/time/local-date";
import { toTargetFn, type TargetInput } from "./targets";

export * from "./targets";

/**
 * Streak and stats logic. Pure functions, no database, fully unit tested.
 *
 * Input is a list of daily totals keyed by local date (the user's calendar day).
 * Days that aren't in the list count as 0. Duplicate dates are added together.
 * `target` is a fixed number or a per-day function (see ./targets.ts), so each
 * day is judged against the target that applied on that day.
 */

export interface DayTotal {
  /** YYYY-MM-DD in the user's timezone. */
  localDate: string;
  total: number;
}

export interface Stats {
  /** Consecutive target-hit days ending today (or yesterday, if today isn't hit yet). */
  currentStreak: number;
  longestStreak: number;
  daysHitTarget: number;
  /** Average per day over the last 7 days including today (see `averageOver`). */
  average7: number;
  average30: number;
  bestDay: DayTotal | null;
  lifetimeTotal: number;
}

/** Merges duplicates and drops empty days. Returns a date → total map. */
export function toTotalsMap(days: readonly DayTotal[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const d of days) {
    if (d.total <= 0) continue;
    map.set(d.localDate, (map.get(d.localDate) ?? 0) + d.total);
  }
  return map;
}

/** Consecutive target-hit days ending exactly on `endDate` (0 if endDate missed). */
export function streakEndingOn(
  totals: Map<string, number>,
  target: TargetInput,
  endDate: string,
): number {
  const targetOn = toTargetFn(target);
  let streak = 0;
  let day = endDate;
  while ((totals.get(day) ?? 0) >= targetOn(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/**
 * Current streak. Today still in progress does not break it: if today isn't
 * hit yet, the streak that ended yesterday still counts.
 */
export function currentStreak(
  totals: Map<string, number>,
  target: TargetInput,
  today: string,
): number {
  const throughToday = streakEndingOn(totals, target, today);
  return throughToday > 0 ? throughToday : streakEndingOn(totals, target, addDays(today, -1));
}

export function longestStreak(totals: Map<string, number>, target: TargetInput): number {
  const targetOn = toTargetFn(target);
  const hitDays = [...totals.entries()]
    .filter(([d, t]) => t >= targetOn(d))
    .map(([d]) => d)
    .sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of hitDays) {
    run = prev !== null && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return longest;
}

/**
 * Average per day over the last `n` calendar days ending today, counting
 * missed days as 0. A newer account averages over the days since its first
 * logged day instead, so a 3-day-old account isn't divided by 30.
 */
export function averageOver(
  totals: Map<string, number>,
  today: string,
  n: number,
  firstDay: string | null,
): number {
  if (!firstDay || firstDay > today) return 0;
  const span = Math.min(n, daysBetween(firstDay, today) + 1);
  let sum = 0;
  for (let i = 0; i < span; i++) sum += totals.get(addDays(today, -i)) ?? 0;
  return Math.round(sum / span);
}

export function computeStats(days: readonly DayTotal[], target: TargetInput, today: string): Stats {
  const targetOn = toTargetFn(target);
  const totals = toTotalsMap(days);
  const dates = [...totals.keys()].sort();
  const firstDay = dates[0] ?? null;

  let bestDay: DayTotal | null = null;
  let lifetime = 0;
  let hit = 0;
  for (const d of dates) {
    const t = totals.get(d) ?? 0;
    lifetime += t;
    if (t >= targetOn(d)) hit++;
    // Ties keep the earlier day.
    if (!bestDay || t > bestDay.total) bestDay = { localDate: d, total: t };
  }

  return {
    currentStreak: currentStreak(totals, target, today),
    longestStreak: longestStreak(totals, target),
    daysHitTarget: hit,
    average7: averageOver(totals, today, 7, firstDay),
    average30: averageOver(totals, today, 30, firstDay),
    bestDay,
    lifetimeTotal: lifetime,
  };
}
