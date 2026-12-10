import { z } from "zod";
import { objectIdStringSchema } from "@/lib/validation/common";

/**
 * Input rules for every set operation. Used on the server (always) and the
 * client (for instant feedback). `.strict()` rejects unknown fields, and
 * every field is a plain number or string, so query operators can't sneak in.
 */

export const MIN_REPS = 1;
export const MAX_REPS = 500;

export const repsSchema = z
  .number({ error: "Enter a number of push-ups" })
  .int("Use a whole number")
  .min(MIN_REPS, `At least ${MIN_REPS}`)
  .max(MAX_REPS, `At most ${MAX_REPS} in one set`);

export const logSetSchema = z.object({ reps: repsSchema }).strict();

export const editSetSchema = z.object({ setId: objectIdStringSchema, reps: repsSchema }).strict();

export const deleteSetSchema = z.object({ setId: objectIdStringSchema }).strict();

/** Undo a delete: put back a set with its original time. */
export const restoreSetSchema = z
  .object({ reps: repsSchema, createdAt: z.iso.datetime({ offset: true }) })
  .strict();

export type LogSetInput = z.infer<typeof logSetSchema>;
export type EditSetInput = z.infer<typeof editSetSchema>;
export type DeleteSetInput = z.infer<typeof deleteSetSchema>;
export type RestoreSetInput = z.infer<typeof restoreSetSchema>;
