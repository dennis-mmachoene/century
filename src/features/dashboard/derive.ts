import { addDays } from "@/lib/time/local-date";
import type { DashboardData, DayTotal } from "./types";

/**
 * Display-only maths for the dashboard, recomputed as today's total changes.
 * The real, tested stats module (`src/lib/stats`) replaces this in build Step 2.
 */

export interface WeekDay {
  localDate: string;
  total: number;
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
  const hit = todayTotal >= data.target;
  // Calendar week, Monday to Sunday, like a fitness app's week rings.
  const totals = new Map(data.previousDays.map((d) => [d.localDate, d.total]));
  totals.set(data.todayLocalDate, todayTotal);
  const mondayOffset = (new Date(`${data.todayLocalDate}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(data.todayLocalDate, -mondayOffset);
  const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const localDate = addDays(monday, i);
    return {
      localDate,
      total: totals.get(localDate) ?? 0,
      isToday: localDate === data.todayLocalDate,
      isFuture: localDate > data.todayLocalDate,
      ...weekday(localDate),
    };
  });
  // Average over the last 7 days ending today (not the calendar week).
  let sum7 = 0;
  for (let i = 0; i < 7; i++) sum7 += totals.get(addDays(data.todayLocalDate, -i)) ?? 0;
  const avg7 = Math.round(sum7 / 7);
  const todayAsDay = { localDate: data.todayLocalDate, total: todayTotal };
  const best =
    data.bestDayBeforeToday && data.bestDayBeforeToday.total >= todayTotal
      ? data.bestDayBeforeToday
      : todayAsDay;

  return {
    todayTotal,
    remaining: Math.max(0, data.target - todayTotal),
    over: Math.max(0, todayTotal - data.target),
    hit,
    // Today still in progress doesn't break the streak; hitting it extends it.
    streak: data.streakBeforeToday + (hit ? 1 : 0),
    week,
    avg7,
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
