import { describe, expect, it } from "vitest";
import { addDays, daysBetween, isLocalDate, localDateOf } from "@/lib/time/local-date";

describe("localDateOf", () => {
  it("uses the user's timezone, not UTC", () => {
    // 23:30 UTC on 10 Dec is already 11 Dec in Johannesburg (UTC+2).
    const instant = new Date("2026-12-10T23:30:00Z");
    expect(localDateOf(instant, "UTC")).toBe("2026-12-10");
    expect(localDateOf(instant, "Africa/Johannesburg")).toBe("2026-12-11");
    expect(localDateOf(instant, "America/Los_Angeles")).toBe("2026-12-10");
  });

  it("puts sets just either side of local midnight on different days", () => {
    const tz = "Africa/Johannesburg";
    expect(localDateOf(new Date("2026-12-10T21:59:59Z"), tz)).toBe("2026-12-10"); // 23:59:59
    expect(localDateOf(new Date("2026-12-10T22:00:00Z"), tz)).toBe("2026-12-11"); // 00:00:00
  });

  it("handles the spring-forward DST gap (New York, 8 March 2026)", () => {
    const tz = "America/New_York";
    // 06:59 UTC = 01:59 EST; 07:00 UTC = 03:00 EDT (02:xx never exists).
    expect(localDateOf(new Date("2026-03-08T06:59:00Z"), tz)).toBe("2026-03-08");
    expect(localDateOf(new Date("2026-03-08T07:00:00Z"), tz)).toBe("2026-03-08");
    // Midnight before the change is still 05:00 UTC, midnight after is 04:00 UTC.
    expect(localDateOf(new Date("2026-03-08T04:59:00Z"), tz)).toBe("2026-03-07");
    expect(localDateOf(new Date("2026-03-09T03:59:00Z"), tz)).toBe("2026-03-08");
    expect(localDateOf(new Date("2026-03-09T04:00:00Z"), tz)).toBe("2026-03-09");
  });

  it("handles the fall-back DST repeat hour (New York, 1 November 2026)", () => {
    const tz = "America/New_York";
    // 01:30 happens twice: 05:30 UTC (EDT) and 06:30 UTC (EST). Same day both times.
    expect(localDateOf(new Date("2026-11-01T05:30:00Z"), tz)).toBe("2026-11-01");
    expect(localDateOf(new Date("2026-11-01T06:30:00Z"), tz)).toBe("2026-11-01");
    // The day is 25 hours long: it ends at 04:59 UTC on 2 Nov.
    expect(localDateOf(new Date("2026-11-02T04:59:00Z"), tz)).toBe("2026-11-01");
    expect(localDateOf(new Date("2026-11-02T05:00:00Z"), tz)).toBe("2026-11-02");
  });

  it("keeps each set on the day it was logged when the user changes timezone", () => {
    // Logged in Johannesburg, then the user moves to New York.
    const first = new Date("2026-12-10T21:00:00Z"); // 23:00 SAST, 10 Dec
    const second = new Date("2026-12-11T02:00:00Z"); // 21:00 EST, 10 Dec in New York
    expect(localDateOf(first, "Africa/Johannesburg")).toBe("2026-12-10");
    expect(localDateOf(second, "America/New_York")).toBe("2026-12-10");
    // Both sets count toward the same calendar day, because the date is stored at write time.
  });
});

describe("addDays / daysBetween", () => {
  it("crosses months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("is not affected by DST (always whole calendar days)", () => {
    expect(addDays("2026-03-07", 2)).toBe("2026-03-09");
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(daysBetween("2026-11-02", "2026-10-31")).toBe(-2);
  });
});

describe("isLocalDate", () => {
  it.each(["2026-12-10", "2028-02-29"])("accepts %s", (v) => expect(isLocalDate(v)).toBe(true));
  it.each(["2026-02-30", "2026-13-01", "10/12/2026", "", 20261210, { $gt: "" }])(
    "rejects %s",
    (v) => expect(isLocalDate(v)).toBe(false),
  );
});
