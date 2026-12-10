import "server-only";
import { findDailyTotals, findSetsForDay } from "@/lib/repositories/sets.repository";
import type { UserProfile } from "@/lib/repositories/users.repository";
import { computeStats, streakEndingOn, toTotalsMap } from "@/lib/stats";
import { addDays, localDateOf } from "@/lib/time/local-date";
import type { DashboardData, DayTotal } from "./types";

/**
 * Loads everything the dashboard needs for the signed-in user.
 * Same shape as the old mock, so the UI didn't have to change.
 */
export async function getDashboardData(
  user: UserProfile,
  now = new Date(),
): Promise<DashboardData> {
  const today = localDateOf(now, user.timezone);
  const yesterday = addDays(today, -1);

  const [todaySets, allTotals] = await Promise.all([
    findSetsForDay(user.id, today),
    findDailyTotals(user.id),
  ]);

  // Everything before today; today's total is added live in the browser.
  const before = allTotals.filter((d) => d.localDate < today);
  const totals = toTotalsMap(before);
  const stats = computeStats(before, user.dailyTarget, yesterday);

  const previousDays: DayTotal[] = Array.from({ length: 29 }, (_, i) => {
    const localDate = addDays(today, i - 29);
    return { localDate, total: totals.get(localDate) ?? 0 };
  });

  return {
    firstName: user.name.trim().split(/\s+/)[0] ?? user.name,
    target: user.dailyTarget,
    timezone: user.timezone,
    timezoneConfirmed: user.timezoneConfirmed,
    todayLocalDate: today,
    todaySets: todaySets.map(({ id, reps, createdAt }) => ({ id, reps, createdAt })),
    previousDays,
    lifetimeBeforeToday: stats.lifetimeTotal,
    bestDayBeforeToday: stats.bestDay,
    daysHitBeforeToday: stats.daysHitTarget,
    streakBeforeToday: streakEndingOn(totals, user.dailyTarget, yesterday),
  };
}
