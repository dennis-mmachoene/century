import "server-only";
import { findDailyTotals } from "@/lib/repositories/sets.repository";
import type { UserProfile } from "@/lib/repositories/users.repository";
import { toTotalsMap } from "@/lib/stats";
import { addDays, daysBetween, localDateOf } from "@/lib/time/local-date";
import type { DayTotal, HistoryData } from "./types";

/** Every day from the first logged day to today, with 0 for days without sets. */
export async function getHistoryData(user: UserProfile, now = new Date()): Promise<HistoryData> {
  const today = localDateOf(now, user.timezone);
  const totals = toTotalsMap(await findDailyTotals(user.id));
  const first = [...totals.keys()].sort()[0];
  const base = { target: user.dailyTarget, timezone: user.timezone, todayLocalDate: today };
  if (!first) return { ...base, days: [] };

  const start = first < today ? first : today;
  const span = daysBetween(start, today);
  const days: DayTotal[] = Array.from({ length: span + 1 }, (_, i) => {
    const localDate = addDays(start, i);
    return { localDate, total: totals.get(localDate) ?? 0 };
  });
  return { ...base, days };
}
