/**
 * Daily targets over time.
 *
 * Each day is judged against the target that applied ON that day, so raising
 * your target never rewrites past streaks. The history is a list of changes:
 * "from this local date on, the target is N".
 */

export interface TargetChange {
  /** YYYY-MM-DD (user's local date) the target starts applying. */
  from: string;
  target: number;
}

/** A function giving the target for any local date. */
export type TargetFn = (localDate: string) => number;

/** Accepts a fixed number or a per-day function. */
export type TargetInput = number | TargetFn;

export function toTargetFn(target: TargetInput): TargetFn {
  return typeof target === "number" ? () => target : target;
}

/**
 * Builds the per-day target function from a user's history.
 * No history means the current target applies to every day (accounts that
 * never changed their target). Dates before the first change use the first entry.
 */
export function targetResolver(
  history: readonly TargetChange[] | undefined,
  current: number,
): TargetFn {
  if (!history || history.length === 0) return () => current;
  const sorted = [...history].sort((a, b) => a.from.localeCompare(b.from));
  return (localDate) => {
    let target = sorted[0]?.target ?? current;
    for (const change of sorted) {
      if (change.from <= localDate) target = change.target;
      else break;
    }
    return target;
  };
}

/**
 * The history after setting a new target today. The first change also records
 * the old target as applying to all earlier days, so the past keeps its target.
 */
export function withTargetChange(
  history: readonly TargetChange[] | undefined,
  previousTarget: number,
  newTarget: number,
  today: string,
): TargetChange[] {
  const base: TargetChange[] =
    history && history.length > 0 ? [...history] : [{ from: "0000-01-01", target: previousTarget }];
  // Several changes on the same day: the last one wins.
  const kept = base.filter((c) => c.from !== today);
  kept.push({ from: today, target: newTarget });
  return kept.sort((a, b) => a.from.localeCompare(b.from));
}
