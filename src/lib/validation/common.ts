import { z } from "zod";

/**
 * Shared Zod building blocks. Safe to import on client and server.
 *
 * Every schema here produces plain strings or numbers, never objects,
 * so a value like `{ "$ne": null }` can never reach a MongoDB query.
 */

export const emailSchema = z
  .string({ error: "Enter your email" })
  .trim()
  .toLowerCase()
  .max(254, "That email is too long")
  .pipe(z.email({ error: "Enter a valid email" }));

const encoder = new TextEncoder();

/** bcrypt only reads the first 72 bytes, so longer passwords are refused. */
export const newPasswordSchema = z
  .string({ error: "Enter a password" })
  .min(10, "Use at least 10 characters")
  .refine((v) => encoder.encode(v).length <= 72, "Use 72 characters or fewer");

/** Login only checks shape, not strength, so old passwords still work. */
export const loginPasswordSchema = z
  .string({ error: "Enter your password" })
  .min(1, "Enter your password")
  .max(256, "Password is too long");

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .max(60, "Use 60 characters or fewer")
  // Letters, marks, numbers, spaces and a few common name characters.
  .regex(/^[\p{L}\p{M}\p{N} .'-]+$/u, "Use letters, numbers, spaces, . ' or -");

export function isValidTimeZone(tz: string): boolean {
  if (tz.length === 0 || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const timezoneSchema = z.string().trim().refine(isValidTimeZone, "Unknown timezone");

/** A 24-character hex MongoDB ObjectId, as a string. */
export const objectIdStringSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const DEFAULT_DAILY_TARGET = 100;
export const DEFAULT_TIMEZONE = "UTC";
