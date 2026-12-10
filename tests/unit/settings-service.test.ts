import { describe, expect, it, vi } from "vitest";

const calls: string[] = [];
vi.mock("@/lib/repositories/sets.repository", () => ({
  deleteAllSetsForUser: vi.fn(async (id: string) => {
    calls.push(`sets:${id}`);
    return 3;
  }),
}));
vi.mock("@/lib/repositories/users.repository", () => ({
  updateUserSettings: vi.fn(async () => true),
  deleteUserAndAccounts: vi.fn(async (id: string) => {
    calls.push(`user:${id}`);
    return true;
  }),
}));

const { deleteAccount, saveSettings } = await import("@/features/settings/service");
const usersRepo = await import("@/lib/repositories/users.repository");

const USER = "65a1b2c3d4e5f60718293a4b";

describe("deleteAccount", () => {
  it("erases the user's sets first, then their sign-in accounts and user record", async () => {
    expect(await deleteAccount(USER)).toBe(true);
    expect(calls).toEqual([`sets:${USER}`, `user:${USER}`]);
  });
});

describe("saveSettings", () => {
  it("only ever updates the session user's own record", async () => {
    await saveSettings(USER, { dailyTarget: 150 });
    expect(usersRepo.updateUserSettings).toHaveBeenCalledWith(USER, { dailyTarget: 150 });
  });
});
