import { describe, expect, it } from "vitest";
import { heatLevel } from "@/components/ui/heatmap";
import { deriveStats, formatTime } from "@/features/dashboard/derive";
import { addDays, getMockDashboard, getMockHistory } from "../fixtures/mock-data";

describe("heatLevel", () => {
  it("buckets totals against the target", () => {
    expect(heatLevel(0, 100)).toBe(0);
    expect(heatLevel(49, 100)).toBe(1);
    expect(heatLevel(50, 100)).toBe(2);
    expect(heatLevel(99, 100)).toBe(2);
    expect(heatLevel(100, 100)).toBe(3);
    expect(heatLevel(160, 100)).toBe(3);
  });
});

describe("mock data", () => {
  const input = {
    userId: "u1",
    name: "Naledi Moremi",
    target: 100,
    timezone: "Africa/Johannesburg",
  };
  const now = new Date("2026-12-10T10:30:00Z");

  it("is deterministic for the same user and moment", () => {
    expect(getMockDashboard({ ...input, now })).toEqual(getMockDashboard({ ...input, now }));
  });

  it("agrees between the dashboard and history for past days", () => {
    const dash = getMockDashboard({ ...input, now });
    const hist = getMockHistory({ ...input, now });
    const byDate = new Map(hist.days.map((d) => [d.localDate, d.total]));
    for (const d of dash.previousDays) expect(byDate.get(d.localDate)).toBe(d.total);
    expect(hist.days.at(-1)?.localDate).toBe(dash.todayLocalDate);
  });

  it("supports an empty history", () => {
    expect(getMockHistory({ ...input, now, empty: true }).days).toEqual([]);
  });
});

describe("deriveStats", () => {
  const data = getMockDashboard({
    userId: "u1",
    name: "N",
    target: 100,
    timezone: "UTC",
    now: new Date("2026-12-10T12:00:00Z"),
  });

  it("extends the streak and day count only when today hits the target", () => {
    const below = deriveStats(data, 99);
    const hit = deriveStats(data, 100);
    expect(hit.streak).toBe(below.streak + 1);
    expect(hit.daysHit).toBe(below.daysHit + 1);
    expect(below.remaining).toBe(1);
    expect(deriveStats(data, 130).over).toBe(30);
  });

  it("shows the calendar week Monday to Sunday, with later days marked as future", () => {
    // 10 Dec 2026 is a Thursday.
    const { week } = deriveStats(data, 0);
    expect(week.map((d) => d.label).join("")).toBe("MTWTFSS");
    expect(week[0]?.localDate).toBe(addDays(data.todayLocalDate, -3));
    expect(week[3]?.isToday).toBe(true);
    expect(week.slice(4).every((d) => d.isFuture)).toBe(true);
  });
});

describe("lapFraction", async () => {
  const { lapFraction } = await import("@/components/ui/progress-ring");
  it("wraps progress past 100% into laps", () => {
    expect(lapFraction(0)).toBe(0);
    expect(lapFraction(0.4)).toBe(0.4);
    expect(lapFraction(1)).toBe(1);
    expect(lapFraction(1.25)).toBeCloseTo(0.25);
    expect(lapFraction(2)).toBe(1);
    expect(lapFraction(625 / 140)).toBeCloseTo(0.464, 2);
  });
});

describe("formatTime", () => {
  it("formats in the user's timezone with a plain space", () => {
    expect(formatTime("2026-12-10T12:14:00Z", "Africa/Johannesburg")).toBe("2:14 PM");
  });
});

describe("limeForOver", async () => {
  const { limeForOver, overDepth } = await import("@/lib/design/over-target");
  it("is plain lime at or below the target", () => {
    expect(limeForOver(100, 100)).toBe("var(--lime)");
    expect(limeForOver(40, 100)).toBe("var(--lime)");
  });
  it("gets deeper the further over, capped at double the target", () => {
    expect(overDepth(150, 100)).toBe(0.5);
    expect(limeForOver(150, 100)).toBe("color-mix(in oklab, var(--lime-deep) 50%, var(--lime))");
    expect(limeForOver(400, 100)).toBe("color-mix(in oklab, var(--lime-deep) 100%, var(--lime))");
  });
  it("respects a contrast cap for cells with text", () => {
    expect(limeForOver(400, 100, 0.75)).toBe(
      "color-mix(in oklab, var(--lime-deep) 75%, var(--lime))",
    );
  });
});

describe("ringThickness", async () => {
  const { ringThickness } = await import("@/lib/design/over-target");
  it("stays at the base thickness up to the target", () => {
    expect(ringThickness(24, 40, 100)).toBe(24);
    expect(ringThickness(24, 100, 100)).toBe(24);
  });
  it("thickens past the target and keeps growing to a cap", () => {
    expect(ringThickness(24, 150, 100)).toBeCloseTo(27);
    expect(ringThickness(24, 200, 100)).toBeCloseTo(30);
    expect(ringThickness(24, 300, 100)).toBeCloseTo(36);
    expect(ringThickness(24, 900, 100)).toBeCloseTo(36);
  });
});
