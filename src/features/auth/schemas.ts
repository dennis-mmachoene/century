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
