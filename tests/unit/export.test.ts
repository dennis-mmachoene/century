import { describe, expect, it } from "vitest";
import { buildCsvExport, buildJsonExport } from "@/features/export/build";
import { profileFixture } from "../fixtures/profile";

const sets = [
  { id: "a".repeat(24), reps: 20, localDate: "2026-12-09", createdAt: "2026-12-09T06:00:00.000Z" },
  { id: "b".repeat(24), reps: 15, localDate: "2026-12-10", createdAt: "2026-12-10T07:30:00.000Z" },
];

describe("data export", () => {
  it("JSON holds the account and every set, and no password hash", () => {
    const json = buildJsonExport(
      profileFixture({ email: "d@example.com" }),
      ["google"],
      sets,
      new Date("2026-12-10T12:00:00Z"),
    );
    const data = JSON.parse(json);
    expect(data.account.email).toBe("d@example.com");
    expect(data.account.signInMethods).toEqual(["password", "google"]);
    expect(data.sets).toHaveLength(2);
    expect(json).not.toMatch(/hash/i);
  });

  it("CSV has a header and one row per set", () => {
    expect(buildCsvExport(sets)).toBe(
      "local_date,logged_at_utc,reps\r\n" +
        "2026-12-09,2026-12-09T06:00:00.000Z,20\r\n" +
        "2026-12-10,2026-12-10T07:30:00.000Z,15\r\n",
    );
  });
});
