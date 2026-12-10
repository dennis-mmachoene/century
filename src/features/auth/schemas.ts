import { z } from "zod";
import {
  displayNameSchema,
  emailSchema,
  loginPasswordSchema,
  newPasswordSchema,
  timezoneSchema,
} from "@/lib/validation/common";

/** `.strict()` rejects any field we did not ask for. */
export const signUpSchema = z
  .object({
    name: displayNameSchema,
    email: emailSchema,
    password: newPasswordSchema,
    timezone: timezoneSchema.optional(),
  })
  .strict();

export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z
  .object({
    email: emailSchema,
    password: loginPasswordSchema,
  })
  .strict();

export type SignInInput = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema }).strict();

/** Tokens are 32 random bytes in base64url: exactly 43 characters. */
export const resetTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This link isn't valid.");

export const resetPasswordSchema = z
  .object({
    token: resetTokenSchema,
    password: newPasswordSchema,
    confirm: z.string(),
  })
  .strict()
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match",
  });
