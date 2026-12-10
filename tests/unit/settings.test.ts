import { describe, expect, it } from "vitest";
import {
  dailyTargetSchema,
  deleteAccountSchema,
  profileSchema,
  timezoneUpdateSchema,
} from "@/features/settings/schemas";

describe("settings schemas", () => {
  it("validates the display name", () => {
    expect(profileSchema.safeParse({ name: "Dennis" }).success).toBe(true);
    expect(profileSchema.safeParse({ name: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "<b>x</b>" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "Dennis", email: "x@y.z" }).success).toBe(false);
  });

  it("keeps the daily target a whole number from 10 to 1000", () => {
    expect(dailyTargetSchema.safeParse({ dailyTarget: 100 }).success).toBe(true);
    for (const bad of [9, 1001, 50.5, "100", { $gt: 0 }]) {
      expect(dailyTargetSchema.safeParse({ dailyTarget: bad }).success).toBe(false);
    }
  });

  it("only accepts real IANA timezones", () => {
    expect(timezoneUpdateSchema.safeParse({ timezone: "Africa/Johannesburg" }).success).toBe(true);
    expect(timezoneUpdateSchema.safeParse({ timezone: "Mars/Base" }).success).toBe(false);
  });

  it("requires typing DELETE exactly to delete the account", () => {
    expect(deleteAccountSchema.safeParse({ confirm: "DELETE" }).success).toBe(true);
    for (const bad of ["delete", "DELETE ", "", undefined]) {
      expect(deleteAccountSchema.safeParse({ confirm: bad }).success).toBe(false);
    }
  });

  it("rejects a client-supplied userId on any settings input", () => {
    expect(
      dailyTargetSchema.safeParse({ dailyTarget: 100, userId: "65a1b2c3d4e5f60718293a4b" }).success,
    ).toBe(false);
  });
});
