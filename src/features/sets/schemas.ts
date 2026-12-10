import { z } from "zod";
import { objectIdStringSchema } from "@/lib/validation/common";

/**
 * Input rules for every set operation. `.strict()` rejects unknown fields
 * (including any client-sent userId), and every field is a plain number or
 * string, so query operators can't sneak in.
 */

export const MIN_REPS = 1;
export const MAX_REPS = 500;

export const repsSchema = z
  .number({ error: "Enter a number of push-ups" })
  .int("Use a whole number")
  .min(MIN_REPS, `At least ${MIN_REPS}`)
  .max(MAX_REPS, `At most ${MAX_REPS} in one set`);

/**
 * The client picks the set's id when you tap, so a retry of the same tap
 * can never create a second set (idempotency).
 */
export const logSetSchema = z.object({ id: objectIdStringSchema, reps: repsSchema }).strict();

export const editSetSchema = z.object({ setId: objectIdStringSchema, reps: repsSchema }).strict();

export const deleteSetSchema = z.object({ setId: objectIdStringSchema }).strict();

/** Undo a delete: restores that exact set (only possible within 24 hours). */
export const restoreSetSchema = z.object({ setId: objectIdStringSchema }).strict();
