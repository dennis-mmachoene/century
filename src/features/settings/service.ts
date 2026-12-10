import "server-only";
import { deleteAllSetsForUser } from "@/lib/repositories/sets.repository";
import {
  deleteUserAndAccounts,
  updateUserSettings,
  type SettingsPatch,
} from "@/lib/repositories/users.repository";

/** Saves the user's own settings. `userId` always comes from the session. */
export async function saveSettings(userId: string, patch: SettingsPatch): Promise<boolean> {
  return updateUserSettings(userId, patch);
}

/**
 * Permanently erases the account: every set first, then linked sign-in
 * accounts and the user record. If anything fails part-way, running it
 * again finishes the job (each step only deletes what's left).
 */
export async function deleteAccount(userId: string): Promise<boolean> {
  await deleteAllSetsForUser(userId);
  return deleteUserAndAccounts(userId);
}
