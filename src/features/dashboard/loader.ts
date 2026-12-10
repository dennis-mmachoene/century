import "server-only";
import { findDailyTotals, findSetsForDay } from "@/lib/repositories/sets.repository";
import type { UserProfile } from "@/lib/repositories/users.repository";
import { computeStats, streakEndingOn, targetResolver, toTotalsMap } from "@/lib/stats";
import { addDays, localDateOf } from "@/lib/time/local-date";
import type { DashboardData, DaySummary } from "./types";

export async function getDashboardData(
  user: UserProfile,
  now = new Date(),
): Promise<DashboardData> {
  const today = localDateOf(now, user.timezone);
  const yesterday = addDays(today, -1);
  const targetOn = targetResolver(user.targetHistory, user.dailyTarget);

  const [day, allTotals] = await Promise.all([
    findSetsForDay(user.id, today),
    findDailyTotals(user.id),
  ]);

  // Everything before today; today's total is added live in the browser.
  const before = allTotals.filter((d) => d.localDate < today);
  const totals = toTotalsMap(before);
  const stats = computeStats(before, targetOn, yesterday);

  const previousDays: DaySummary[] = Array.from({ length: 29 }, (_, i) => {
    const localDate = addDays(today, i - 29);
    return { localDate, total: totals.get(localDate) ?? 0, target: targetOn(localDate) };
  });

  return {
    userId: user.id,
    firstName: user.name.trim().split(/\s+/)[0] ?? user.name,
    target: targetOn(today),
    timezone: user.timezone,
    timezoneConfirmed: user.timezoneConfirmed,
    todayLocalDate: today,
    todaySets: day.sets.map(({ id, reps, createdAt }) => ({ id, reps, createdAt })),
    todayTruncated: day.truncated,
    previousDays,
    firstLocalDate: before[0]?.localDate ?? null,
    lifetimeBeforeToday: stats.lifetimeTotal,
    bestDayBeforeToday: stats.bestDay,
    daysHitBeforeToday: stats.daysHitTarget,
    streakBeforeToday: streakEndingOn(totals, targetOn, yesterday),
  };
}
