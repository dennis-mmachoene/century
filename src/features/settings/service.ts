import "server-only";
import { withTargetChange } from "@/lib/stats";
import { localDateOf } from "@/lib/time/local-date";
import { deleteAllSetsForUser } from "@/lib/repositories/sets.repository";
import { deleteTokensForUser } from "@/lib/repositories/tokens.repository";
import {
  deleteUserAndAccounts,
  getUserProfile,
  updateUserSettings,
  type SettingsPatch,
} from "@/lib/repositories/users.repository";

type SettingsInput = Omit<SettingsPatch, "targetHistory">;

/**
 * Saves the user's own settings. `userId` always comes from the session.
 * A new daily target applies from today: past days keep the target they had,
 * so changing it never rewrites your streak or history.
 */
export async function saveSettings(
  userId: string,
  patch: SettingsInput,
  now: Date = new Date(),
): Promise<boolean> {
  if (patch.dailyTarget === undefined) return updateUserSettings(userId, patch);
  const profile = await getUserProfile(userId);
  if (!profile) return false;
  if (profile.dailyTarget === patch.dailyTarget) return true;
  const targetHistory = withTargetChange(
    profile.targetHistory ?? [],
    profile.dailyTarget,
    patch.dailyTarget,
    localDateOf(now, profile.timezone),
  );
  return updateUserSettings(userId, { ...patch, targetHistory });
}

/**
 * Permanently erases the account: every set and email link, then linked
 * sign-in accounts and the user record, then sets once more. The last step catches a set that a
 * request already in flight wrote during deletion. If anything fails
 * part-way, running it again finishes the job.
 */
export async function deleteAccount(userId: string): Promise<boolean> {
  await deleteAllSetsForUser(userId);
  await deleteTokensForUser(userId);
  const deleted = await deleteUserAndAccounts(userId);
  await deleteAllSetsForUser(userId);
  return deleted;
}
