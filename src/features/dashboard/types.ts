/**
 * The data the dashboard needs, loaded by `./loader.ts` from MongoDB.
 * `@/lib/mock` produces the same shape for tests and design previews.
 */

export interface LoggedSet {
  id: string;
  /** Stable key for the UI while a new set swaps its temporary id for the saved one. */
  clientKey?: string;
  reps: number;
  /** UTC instant, ISO string. */
  createdAt: string;
}

export interface DayTotal {
  /** YYYY-MM-DD in the user's timezone. */
  localDate: string;
  total: number;
}

export interface DashboardData {
  firstName: string;
  target: number;
  timezone: string;
  /** False until a timezone was detected or chosen (new Google sign-ups start on UTC). */
  timezoneConfirmed: boolean;
  /** YYYY-MM-DD in the user's timezone. */
  todayLocalDate: string;
  /** Today's sets, oldest first. */
  todaySets: LoggedSet[];
  /** The 29 days before today, oldest first. */
  previousDays: DayTotal[];
  /** Totals over all days before today. */
  lifetimeBeforeToday: number;
  bestDayBeforeToday: DayTotal | null;
  daysHitBeforeToday: number;
  /** Consecutive target-hit days ending yesterday. */
  streakBeforeToday: number;
}
