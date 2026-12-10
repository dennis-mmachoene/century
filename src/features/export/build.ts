import type { SetRecord } from "@/lib/repositories/sets.repository";
import type { UserProfile } from "@/lib/repositories/users.repository";

/**
 * Builds the "download my data" files. Pure functions, so they're easy to test.
 * The JSON has everything we keep about you; the CSV is just your sets, for
 * opening in a spreadsheet.
 */

export function buildJsonExport(
  user: UserProfile,
  providers: string[],
  sets: SetRecord[],
  now: Date,
): string {
  return JSON.stringify(
    {
      exportedAt: now.toISOString(),
      service: "Century by Open Air",
      account: {
        name: user.name,
        email: user.email,
        emailConfirmed: user.emailVerified,
        signInMethods: [...(user.hasPassword ? ["password"] : []), ...providers],
        timezone: user.timezone,
        dailyTarget: user.dailyTarget,
        targetHistory: user.targetHistory,
        createdAt: user.createdAt.toISOString(),
      },
      sets: sets.map((s) => ({
        id: s.id,
        reps: s.reps,
        localDate: s.localDate,
        loggedAt: s.createdAt,
      })),
    },
    null,
    2,
  );
}

/** Every value is a number, a date or a fixed id, so no cell can be a formula. */
export function buildCsvExport(sets: SetRecord[]): string {
  const rows = sets.map((s) => `${s.localDate},${s.createdAt},${s.reps}`);
  return ["local_date,logged_at_utc,reps", ...rows].join("\r\n") + "\r\n";
}
