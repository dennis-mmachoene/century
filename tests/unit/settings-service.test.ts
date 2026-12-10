import { beforeEach, describe, expect, it, vi } from "vitest";
import { profileFixture } from "../fixtures/profile";

const calls: string[] = [];
vi.mock("@/lib/repositories/sets.repository", () => ({
  deleteAllSetsForUser: vi.fn(async (id: string) => {
    calls.push(`sets:${id}`);
    return 3;
  }),
}));
vi.mock("@/lib/repositories/tokens.repository", () => ({
  deleteTokensForUser: vi.fn(async (id: string) => {
    calls.push(`tokens:${id}`);
  }),
}));
vi.mock("@/lib/repositories/users.repository", () => ({
  getUserProfile: vi.fn(),
  updateUserSettings: vi.fn(async () => true),
  deleteUserAndAccounts: vi.fn(async (id: string) => {
    calls.push(`user:${id}`);
    return true;
  }),
}));

const { deleteAccount, saveSettings } = await import("@/features/settings/service");
const usersRepo = await import("@/lib/repositories/users.repository");

const USER = "65a1b2c3d4e5f60718293a4b";

function profile(dailyTarget: number, targetHistory: { from: string; target: number }[] = []) {
  return profileFixture({ id: USER, dailyTarget, targetHistory });
}

beforeEach(() => {
  vi.clearAllMocks();
  calls.length = 0;
});

describe("deleteAccount", () => {
  it("erases sets and email links, then sign-in accounts and the user, then any set written meanwhile", async () => {
    expect(await deleteAccount(USER)).toBe(true);
    expect(calls).toEqual([`sets:${USER}`, `tokens:${USER}`, `user:${USER}`, `sets:${USER}`]);
  });
});

describe("saveSettings", () => {
  it("only ever updates the session user's own record", async () => {
    await saveSettings(USER, { name: "Dennis" });
    expect(usersRepo.updateUserSettings).toHaveBeenCalledWith(USER, { name: "Dennis" });
  });

  it("records a target change from today, keeping the old target for past days", async () => {
    vi.mocked(usersRepo.getUserProfile).mockResolvedValue(profile(100));
    // 10:00 UTC = 12:00 in Johannesburg on 10 Dec.
    await saveSettings(USER, { dailyTarget: 150 }, new Date("2026-12-10T10:00:00Z"));
    expect(usersRepo.updateUserSettings).toHaveBeenCalledWith(USER, {
      dailyTarget: 150,
      targetHistory: [
        { from: "0000-01-01", target: 100 },
        { from: "2026-12-10", target: 150 },
      ],
    });
  });

  it("does nothing when the target is unchanged", async () => {
    vi.mocked(usersRepo.getUserProfile).mockResolvedValue(profile(100));
    expect(await saveSettings(USER, { dailyTarget: 100 })).toBe(true);
    expect(usersRepo.updateUserSettings).not.toHaveBeenCalled();
  });
});
