import { describe, expect, it } from "vitest";
import {
  averageOver,
  computeStats,
  currentStreak,
  longestStreak,
  toTotalsMap,
  type DayTotal,
} from "@/lib/stats";

const T = 100;
const today = "2026-12-10";
const days = (entries: [string, number][]): DayTotal[] =>
  entries.map(([localDate, total]) => ({ localDate, total }));

describe("currentStreak", () => {
  it("is 0 with no data", () => {
    expect(currentStreak(new Map(), T, today)).toBe(0);
  });

  it("counts consecutive hit days ending today", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-08", 100],
        ["2026-12-09", 120],
        ["2026-12-10", 101],
      ]),
    );
    expect(currentStreak(m, T, today)).toBe(3);
  });

  it("does not break while today is still in progress", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-08", 100],
        ["2026-12-09", 100],
        ["2026-12-10", 40],
      ]),
    );
    expect(currentStreak(m, T, today)).toBe(2);
  });

  it("is broken by a missed day before yesterday", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-07", 100],
        ["2026-12-08", 99],
        ["2026-12-09", 100],
      ]),
    );
    expect(currentStreak(m, T, today)).toBe(1);
  });

  it("is 0 when yesterday and today were both missed", () => {
    const m = toTotalsMap(days([["2026-12-08", 150]]));
    expect(currentStreak(m, T, today)).toBe(0);
  });

  it("crosses month and year boundaries", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-31", 100],
        ["2027-01-01", 100],
      ]),
    );
    expect(currentStreak(m, T, "2027-01-01")).toBe(2);
  });

  it("is unaffected by DST changes (calendar days, not 24-hour blocks)", () => {
    const m = toTotalsMap(
      days([
        ["2026-03-07", 100],
        ["2026-03-08", 100],
        ["2026-03-09", 100],
      ]), // US spring-forward
    );
    expect(currentStreak(m, T, "2026-03-09")).toBe(3);
  });

  it("respects a custom target", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-09", 50],
        ["2026-12-10", 50],
      ]),
    );
    expect(currentStreak(m, 50, today)).toBe(2);
    expect(currentStreak(m, 51, today)).toBe(0);
  });
});

describe("longestStreak", () => {
  it("finds the longest run anywhere in history", () => {
    const m = toTotalsMap(
      days([
        ["2026-11-01", 100],
        ["2026-11-02", 100],
        ["2026-11-03", 100],
        ["2026-11-04", 10],
        ["2026-12-09", 100],
        ["2026-12-10", 100],
      ]),
    );
    expect(longestStreak(m, T)).toBe(3);
  });
});

describe("toTotalsMap", () => {
  it("adds duplicate dates together (e.g. sets from before and after a timezone change)", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-10", 60],
        ["2026-12-10", 50],
      ]),
    );
    expect(m.get("2026-12-10")).toBe(110);
  });
});

describe("averageOver", () => {
  it("counts missed days as zero", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-10", 70],
        ["2026-12-04", 70],
      ]),
    );
    expect(averageOver(m, today, 7, "2026-01-01")).toBe(20);
  });

  it("uses fewer days for a new account", () => {
    const m = toTotalsMap(
      days([
        ["2026-12-09", 100],
        ["2026-12-10", 50],
      ]),
    );
    expect(averageOver(m, today, 30, "2026-12-09")).toBe(75);
  });

  it("is 0 with no history", () => {
    expect(averageOver(new Map(), today, 7, null)).toBe(0);
  });
});

describe("computeStats", () => {
  it("summarises everything", () => {
    const s = computeStats(
      days([
        ["2026-12-06", 130],
        ["2026-12-07", 0],
        ["2026-12-08", 100],
        ["2026-12-09", 110],
        ["2026-12-10", 30],
      ]),
      T,
      today,
    );
    expect(s).toEqual({
      currentStreak: 2,
      longestStreak: 2,
      daysHitTarget: 3,
      average7: 74, // 370 over 5 days since the first logged day
      average30: 74,
      bestDay: { localDate: "2026-12-06", total: 130 },
      lifetimeTotal: 370,
    });
  });

  it("handles an empty history", () => {
    expect(computeStats([], T, today)).toEqual({
      currentStreak: 0,
      longestStreak: 0,
      daysHitTarget: 0,
      average7: 0,
      average30: 0,
      bestDay: null,
      lifetimeTotal: 0,
    });
  });
});

describe("targets over time", () => {
  it("judges each day by the target it had then", async () => {
    const { targetResolver, withTargetChange, currentStreak } = await import("@/lib/stats");
    const history = withTargetChange([], 100, 150, "2026-12-09");
    const targetFor = targetResolver(history, 150);
    expect(targetFor("2026-12-08")).toBe(100);
    expect(targetFor("2026-12-09")).toBe(150);
    // 100 on the 8th met the old target; 150 on the 9th meets the new one.
    const totals = new Map([
      ["2026-12-08", 100],
      ["2026-12-09", 150],
    ]);
    expect(currentStreak(totals, targetFor, "2026-12-09")).toBe(2);
    // Under a flat 150, the 8th would have been a miss.
    expect(currentStreak(totals, 150, "2026-12-09")).toBe(1);
  });

  it("keeps only the last change made on the same day", async () => {
    const { withTargetChange } = await import("@/lib/stats");
    const once = withTargetChange([], 100, 120, "2026-12-10");
    expect(withTargetChange(once, 120, 90, "2026-12-10")).toEqual([
      { from: "0000-01-01", target: 100 },
      { from: "2026-12-10", target: 90 },
    ]);
  });
});
