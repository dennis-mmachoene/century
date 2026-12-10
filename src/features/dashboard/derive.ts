import { averageOver } from "@/lib/stats";
import { addDays } from "@/lib/time/local-date";
import type { DashboardData, DayTotal } from "./types";

/**
 * Today's live numbers: the server sends stats for the days before today, and
 * this adds today's running total as sets are logged. Averages come from the
 * same tested function as everywhere else (`lib/stats`).
 */

export interface WeekDay {
  localDate: string;
  total: number;
  target: number;
  isToday: boolean;
  /** Later this week; nothing logged yet. */
  isFuture: boolean;
  /** One-letter weekday, e.g. "M". */
  label: string;
  /** Full weekday for screen readers, e.g. "Monday". */
  longLabel: string;
}

export interface DerivedStats {
  todayTotal: number;
  remaining: number;
  over: number;
  hit: boolean;
  streak: number;
  week: WeekDay[];
  avg7: number;
  best: DayTotal;
  daysHit: number;
  lifetime: number;
}

const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "narrow", timeZone: "UTC" });
const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });

function weekday(localDate: string) {
  const d = new Date(`${localDate}T12:00:00Z`);
  return { label: weekdayShort.format(d), longLabel: weekdayLong.format(d) };
}

export function deriveStats(data: DashboardData, todayTotal: number): DerivedStats {
  const today = data.todayLocalDate;
  const hit = todayTotal >= data.target;

  const totals = new Map(data.previousDays.map((d) => [d.localDate, d.total]));
  totals.set(today, todayTotal);
  const targets = new Map(data.previousDays.map((d) => [d.localDate, d.target]));

  // Calendar week, Monday to Sunday, like a fitness app's week rings.
  const mondayOffset = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -mondayOffset);
  const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const localDate = addDays(monday, i);
    return {
      localDate,
      total: totals.get(localDate) ?? 0,
      // Future days (and today) use today's target.
      target: targets.get(localDate) ?? data.target,
      isToday: localDate === today,
      isFuture: localDate > today,
      ...weekday(localDate),
    };
  });

  const firstDay = data.firstLocalDate ?? (todayTotal > 0 ? today : null);
  const best =
    data.bestDayBeforeToday && data.bestDayBeforeToday.total >= todayTotal
      ? data.bestDayBeforeToday
      : { localDate: today, total: todayTotal };

  return {
    todayTotal,
    remaining: Math.max(0, data.target - todayTotal),
    over: Math.max(0, todayTotal - data.target),
    hit,
    // Today still in progress doesn't break the streak; hitting it extends it.
    streak: data.streakBeforeToday + (hit ? 1 : 0),
    week,
    avg7: averageOver(totals, today, 7, firstDay),
    best,
    daysHit: data.daysHitBeforeToday + (hit ? 1 : 0),
    lifetime: data.lifetimeBeforeToday + todayTotal,
  };
}

/** "2:14 PM" in the user's timezone, with a plain space (stable across browsers). */
export function formatTime(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("hour")}:${get("minute")} ${get("dayPeriod")}`;
}
