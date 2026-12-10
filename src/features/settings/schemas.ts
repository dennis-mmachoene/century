import { z } from "zod";
import { displayNameSchema, timezoneSchema } from "@/lib/validation/common";

/** Input rules for settings. Strict: unknown fields are rejected. */

export const MIN_TARGET = 10;
export const MAX_TARGET = 1000;

export const profileSchema = z.object({ name: displayNameSchema }).strict();

export const dailyTargetSchema = z
  .object({
    dailyTarget: z
      .number({ error: "Enter a number" })
      .int("Use a whole number")
      .min(MIN_TARGET, `At least ${MIN_TARGET}`)
      .max(MAX_TARGET, `At most ${MAX_TARGET}`),
  })
  .strict();

export const timezoneUpdateSchema = z.object({ timezone: timezoneSchema }).strict();

/** The user must type DELETE exactly. */
export const deleteAccountSchema = z.object({ confirm: z.literal("DELETE") }).strict();
