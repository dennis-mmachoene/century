import { beforeEach, describe, expect, it, vi } from "vitest";

// The service talks to the database only through these repositories.
vi.mock("@/lib/repositories/sets.repository", () => ({
  insertSet: vi.fn(),
  updateSetReps: vi.fn(),
  deleteSetById: vi.fn(),
  findLatestSetForDay: vi.fn(),
}));
vi.mock("@/lib/repositories/users.repository", () => ({
  getUserProfile: vi.fn(),
}));

const setsRepo = await import("@/lib/repositories/sets.repository");
const usersRepo = await import("@/lib/repositories/users.repository");
const service = await import("@/features/sets/service");
const { deleteSetSchema, editSetSchema, logSetSchema, restoreSetSchema } =
  await import("@/features/sets/schemas");

const USER = "65a1b2c3d4e5f60718293a4b";
const OTHER_SET = "65a1b2c3d4e5f60718293fff";

function profile(timezone: string) {
  return {
    id: USER,
    name: "N",
    email: "n@example.com",
    image: null,
    timezone,
    timezoneConfirmed: true,
    dailyTarget: 100,
    createdAt: new Date(),
  };
}

beforeEach(() => {
  vi.mocked(usersRepo.getUserProfile).mockResolvedValue(profile("Africa/Johannesburg"));
  vi.mocked(setsRepo.insertSet).mockImplementation(async (s) => ({
    id: "65a1b2c3d4e5f60718290000",
    reps: s.reps,
    localDate: s.localDate,
    createdAt: s.createdAt.toISOString(),
  }));
});

describe("logSet", () => {
  it("computes the local date from the user's timezone, on the server", async () => {
    // 22:30 UTC on 10 Dec = 00:30 on 11 Dec in Johannesburg.
    const r = await service.logSet(USER, 10, new Date("2026-12-10T22:30:00Z"));
    expect(r).toMatchObject({ ok: true, data: { localDate: "2026-12-11", reps: 10 } });
    expect(setsRepo.insertSet).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER, localDate: "2026-12-11" }),
    );
  });

  it("fails if the user no longer exists", async () => {
    vi.mocked(usersRepo.getUserProfile).mockResolvedValue(null);
    expect(await service.logSet(USER, 10)).toEqual({ ok: false, code: "not_found" });
  });
});

describe("ownership", () => {
  it("edits are scoped to the session user; someone else's set is 'not found'", async () => {
    vi.mocked(setsRepo.updateSetReps).mockResolvedValue(null);
    const r = await service.editSet(USER, OTHER_SET, 20);
    expect(setsRepo.updateSetReps).toHaveBeenCalledWith(USER, OTHER_SET, 20);
    expect(r).toEqual({ ok: false, code: "not_found" });
  });

  it("deletes are scoped to the session user", async () => {
    vi.mocked(setsRepo.deleteSetById).mockResolvedValue(null);
    expect(await service.deleteSet(USER, OTHER_SET)).toEqual({ ok: false, code: "not_found" });
    expect(setsRepo.deleteSetById).toHaveBeenCalledWith(USER, OTHER_SET);
  });
});

describe("restoreSet (undo delete)", () => {
  const now = new Date("2026-12-10T12:00:00Z");

  it("puts a recent set back on its original day", async () => {
    const r = await service.restoreSet(USER, 15, "2026-12-10T11:00:00Z", now);
    expect(r).toMatchObject({ ok: true, data: { reps: 15, localDate: "2026-12-10" } });
  });

  it.each(["2026-12-08T11:00:00Z", "2026-12-10T12:30:00Z", "not-a-date"])(
    "refuses old, future or invalid times (%s)",
    async (when) => {
      expect(await service.restoreSet(USER, 15, when, now)).toEqual({ ok: false, code: "invalid" });
      expect(setsRepo.insertSet).not.toHaveBeenCalledWith(expect.objectContaining({ reps: 15 }));
    },
  );
});

describe("set input schemas", () => {
  it("accepts whole numbers from 1 to 500", () => {
    expect(logSetSchema.safeParse({ reps: 1 }).success).toBe(true);
    expect(logSetSchema.safeParse({ reps: 500 }).success).toBe(true);
  });

  it.each([0, 501, 10.5, -5, "10", null, { $gt: 0 }])("rejects reps = %s", (reps) => {
    expect(logSetSchema.safeParse({ reps }).success).toBe(false);
  });

  it("rejects unknown fields, including a client-supplied userId", () => {
    expect(logSetSchema.safeParse({ reps: 10, userId: USER }).success).toBe(false);
    expect(
      editSetSchema.safeParse({ setId: OTHER_SET, reps: 10, localDate: "2026-01-01" }).success,
    ).toBe(false);
  });

  it("rejects operator objects and bad ids for setId", () => {
    expect(deleteSetSchema.safeParse({ setId: { $ne: null } }).success).toBe(false);
    expect(deleteSetSchema.safeParse({ setId: "abc" }).success).toBe(false);
    expect(deleteSetSchema.safeParse({ setId: OTHER_SET }).success).toBe(true);
  });

  it("requires a real ISO time to restore", () => {
    expect(
      restoreSetSchema.safeParse({ reps: 5, createdAt: "2026-12-10T11:00:00.000Z" }).success,
    ).toBe(true);
    expect(restoreSetSchema.safeParse({ reps: 5, createdAt: "yesterday" }).success).toBe(false);
  });
});
