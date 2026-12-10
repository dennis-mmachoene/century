import type { DayTotal } from "@/lib/stats";

export interface LoggedSet {
  /** Chosen by the client when you tap (see sets/schemas.ts), so it never changes. */
  id: string;
  reps: number;
  /** UTC instant, ISO string. */
  createdAt: string;
  /** Still being saved. Shown faintly until the server confirms it. */
  saving?: boolean;
}

/** A day's total together with the target that applied that day. */
export interface DaySummary extends DayTotal {
  target: number;
}

export interface DashboardData {
  /** The signed-in user's own id, so sets saved before a re-sign-in go to the right account. */
  userId: string;
  firstName: string;
  /** Today's target. */
  target: number;
  timezone: string;
  /** False until a timezone was detected or chosen (new Google sign-ups start on UTC). */
  timezoneConfirmed: boolean;
  /** YYYY-MM-DD in the user's timezone. */
  todayLocalDate: string;
  /** Today's sets, oldest first. */
  todaySets: LoggedSet[];
  /** True if today has more sets than the dashboard loads (over 1,000). */
  todayTruncated: boolean;
  /** The 29 days before today, oldest first, each with its own target. */
  previousDays: DaySummary[];
  /** First day anything was logged (before today), for new-account averages. */
  firstLocalDate: string | null;
  lifetimeBeforeToday: number;
  bestDayBeforeToday: DayTotal | null;
  daysHitBeforeToday: number;
  /** Consecutive target-hit days ending yesterday. */
  streakBeforeToday: number;
}

export type { DayTotal };
