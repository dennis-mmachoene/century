import type { DayTotal } from "@/features/dashboard/types";

/**
 * Data for the History page, loaded by `./loader.ts` (daily totals aggregation).
 * `@/lib/mock` produces the same shape for tests and design previews.
 */
export interface HistoryData {
  target: number;
  timezone: string;
  /** YYYY-MM-DD in the user's timezone. */
  todayLocalDate: string;
  /** Every day from the first logged day up to today, oldest first. Days with no sets have total 0. */
  days: DayTotal[];
}

export type { DayTotal };
