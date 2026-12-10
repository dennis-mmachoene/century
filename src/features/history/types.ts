import type { DaySummary } from "@/features/dashboard/types";

export interface HistoryData {
  timezone: string;
  /** YYYY-MM-DD in the user's timezone. */
  todayLocalDate: string;
  /** Every day from the first logged day up to today, oldest first, each with its own target. */
  days: DaySummary[];
  /** Today's target, used for days with no recorded target (e.g. future days). */
  currentTarget: number;
}

export type { DaySummary };
