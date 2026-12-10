import { beforeEach, describe, expect, it, vi } from "vitest";
import { profileFixture } from "../fixtures/profile";

// The service talks to the database only through these repositories.
vi.mock("@/lib/repositories/sets.repository", () => ({
  insertSet: vi.fn(),
  updateSetReps: vi.fn(),
  softDeleteSet: vi.fn(),
  restoreSet: vi.fn(),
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
const SET_ID = "65a1b2c3d4e5f60718290000";
const OTHER_SET = "65a1b2c3d4e5f60718293fff";

function profile(timezone: string) {
  return profileFixture({ id: USER, timezone });
}

const record = (reps: number, localDate = "2026-12-10") => ({
  id: SET_ID,
  reps,
  localDate,
  createdAt: "2026-12-10T10:00:00.000Z",
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usersRepo.getUserProfile).mockResolvedValue(profile("Africa/Johannesburg"));
  vi.mocked(setsRepo.insertSet).mockImplementation(async (s) => ({
    ok: true,
    created: true,
    set: { id: s.id, reps: s.reps, localDate: s.localDate, createdAt: s.createdAt.toISOString() },
  }));
});

describe("logSet", () => {
  it("computes the local date from the user's timezone, on the server", async () => {
    // 22:30 UTC on 10 Dec = 00:30 on 11 Dec in Johannesburg.
    const r = await service.logSet(USER, SET_ID, 10, new Date("2026-12-10T22:30:00Z"));
    expect(r).toMatchObject({ ok: true, data: { id: SET_ID, localDate: "2026-12-11", reps: 10 } });
    expect(setsRepo.insertSet).toHaveBeenCalledWith(
      expect.objectContaining({ id: SET_ID, userId: USER, localDate: "2026-12-11" }),
    );
  });

  it("treats a missing account as signed out", async () => {
    vi.mocked(usersRepo.getUserProfile).mockResolvedValue(null);
    expect(await service.logSet(USER, SET_ID, 10)).toEqual({ ok: false, code: "no_account" });
    expect(setsRepo.insertSet).not.toHaveBeenCalled();
  });

  it("returns the stored set on a retry with the same id (no duplicate)", async () => {
    vi.mocked(setsRepo.insertSet).mockResolvedValue({ ok: true, created: false, set: record(10) });
    const r = await service.logSet(USER, SET_ID, 10);
    expect(r).toEqual({ ok: true, data: record(10) });
  });

  it("refuses an id that belongs to someone else", async () => {
    vi.mocked(setsRepo.insertSet).mockResolvedValue({ ok: false, reason: "id_conflict" });
    expect(await service.logSet(USER, SET_ID, 10)).toEqual({ ok: false, code: "invalid" });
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
    vi.mocked(setsRepo.softDeleteSet).mockResolvedValue(null);
    expect(await service.deleteSet(USER, OTHER_SET)).toEqual({ ok: false, code: "not_found" });
    expect(setsRepo.softDeleteSet).toHaveBeenCalledWith(USER, OTHER_SET);
  });

  it("restores are scoped to the session user", async () => {
    vi.mocked(setsRepo.restoreSet).mockResolvedValue(null);
    expect(await service.restoreSet(USER, OTHER_SET)).toEqual({ ok: false, code: "not_found" });
    expect(setsRepo.restoreSet).toHaveBeenCalledWith(USER, OTHER_SET);
  });
});

describe("delete and undo", () => {
  it("brings back the exact set that was deleted", async () => {
    vi.mocked(setsRepo.softDeleteSet).mockResolvedValue(record(15));
    vi.mocked(setsRepo.restoreSet).mockResolvedValue(record(15));
    expect(await service.deleteSet(USER, SET_ID)).toEqual({ ok: true, data: record(15) });
    expect(await service.restoreSet(USER, SET_ID)).toEqual({ ok: true, data: record(15) });
  });
});

describe("set input schemas", () => {
  it("accepts whole numbers from 1 to 500 with a valid id", () => {
    expect(logSetSchema.safeParse({ id: SET_ID, reps: 1 }).success).toBe(true);
    expect(logSetSchema.safeParse({ id: SET_ID, reps: 500 }).success).toBe(true);
  });

  it.each([0, 501, 10.5, -5, "10", null, { $gt: 0 }])("rejects reps = %s", (reps) => {
    expect(logSetSchema.safeParse({ id: SET_ID, reps }).success).toBe(false);
  });

  it.each(["abc", "", { $ne: null }, "zz1b2c3d4e5f60718293a4bz"])("rejects set id %s", (id) => {
    expect(logSetSchema.safeParse({ id, reps: 10 }).success).toBe(false);
  });

  it("rejects unknown fields, including a client-supplied userId", () => {
    expect(logSetSchema.safeParse({ id: SET_ID, reps: 10, userId: USER }).success).toBe(false);
    expect(
      editSetSchema.safeParse({ setId: OTHER_SET, reps: 10, localDate: "2026-01-01" }).success,
    ).toBe(false);
  });

  it("rejects operator objects and bad ids for setId", () => {
    expect(deleteSetSchema.safeParse({ setId: { $ne: null } }).success).toBe(false);
    expect(deleteSetSchema.safeParse({ setId: "abc" }).success).toBe(false);
    expect(deleteSetSchema.safeParse({ setId: OTHER_SET }).success).toBe(true);
  });

  it("restores by id only (no client-chosen time or amount)", () => {
    expect(restoreSetSchema.safeParse({ setId: OTHER_SET }).success).toBe(true);
    expect(restoreSetSchema.safeParse({ setId: OTHER_SET, reps: 5 }).success).toBe(false);
  });
});
