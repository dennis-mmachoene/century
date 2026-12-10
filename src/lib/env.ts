import "server-only";
import { z } from "zod";

/**
 * Server environment, validated with Zod.
 *
 * `getEnv()` parses process.env once and caches the result. It is called from
 * `src/instrumentation.ts` when the server boots, so a missing or invalid
 * variable stops the server before it serves a single request.
 *
 * This module imports "server-only", so it can never end up in a client bundle.
 */

/** Treats a blank value (e.g. FOO="" copied from .env.example) as "not set". */
function blankAsUnset<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    schema.optional(),
  );
}

const optionalNonEmpty = blankAsUnset(z.string().trim());
const optionalUrl = blankAsUnset(z.url());

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    // MongoDB Atlas
    MONGODB_URI: z
      .string()
      .trim()
      .refine((v) => v.startsWith("mongodb+srv://") || v.startsWith("mongodb://"), {
        message: "must be a mongodb:// or mongodb+srv:// connection string",
      }),
    MONGODB_DB: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{1,64}$/, "letters, digits, _ and - only")
      .default("century"),

    // Auth.js
    AUTH_SECRET: z.string().min(32, "must be at least 32 characters (run: npx auth secret)"),
    AUTH_URL: optionalUrl,
    AUTH_GOOGLE_ID: optionalNonEmpty,
    AUTH_GOOGLE_SECRET: optionalNonEmpty,

    // Upstash Redis (rate limiting). Required in production.
    UPSTASH_REDIS_REST_URL: optionalUrl,
    UPSTASH_REDIS_REST_TOKEN: optionalNonEmpty,

    // Public address of the app, used in links inside emails. Required in
    // production. Links are never built from the request's Host header,
    // which a visitor can fake.
    APP_URL: blankAsUnset(z.url().transform((v) => v.replace(/\/+$/, ""))),

    // Set by Vercel on every deployment.
    VERCEL: optionalNonEmpty,

    // Email (password reset, email confirmation) over SMTP. Required in production.
    SMTP_HOST: optionalNonEmpty.default("smtp.gmail.com"),
    SMTP_PORT: blankAsUnset(z.coerce.number().int().min(1).max(65535)).default(465),
    SMTP_USER: optionalNonEmpty,
    SMTP_PASS: optionalNonEmpty,
    /** e.g. "Century by Open Air <openair.mailer@gmail.com>". Defaults to SMTP_USER. */
    MAIL_FROM: optionalNonEmpty,

    // Where people write about their data (shown on the privacy page).
    PRIVACY_CONTACT_EMAIL: blankAsUnset(z.email()),
  })
  .superRefine((env, ctx) => {
    const hasId = Boolean(env.AUTH_GOOGLE_ID);
    const hasSecret = Boolean(env.AUTH_GOOGLE_SECRET);
    if (hasId !== hasSecret) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_GOOGLE_ID"],
        message: "set both AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET, or neither",
      });
    }

    const hasRedisUrl = Boolean(env.UPSTASH_REDIS_REST_URL);
    const hasRedisToken = Boolean(env.UPSTASH_REDIS_REST_TOKEN);
    if (hasRedisUrl !== hasRedisToken) {
      ctx.addIssue({
        code: "custom",
        path: ["UPSTASH_REDIS_REST_URL"],
        message: "set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or neither",
      });
    }
    // A production build running on your own computer (for testing) doesn't
    // need Upstash, email or https. Only when APP_URL says localhost, and
    // never on Vercel.
    const live = env.NODE_ENV === "production" && !isLocalPreview(env);

    if (live && !(hasRedisUrl && hasRedisToken)) {
      ctx.addIssue({
        code: "custom",
        path: ["UPSTASH_REDIS_REST_URL"],
        message: "Upstash Redis is required in production for rate limiting",
      });
    }
    const hasSmtpUser = Boolean(env.SMTP_USER);
    const hasSmtpPass = Boolean(env.SMTP_PASS);
    if (hasSmtpUser !== hasSmtpPass) {
      ctx.addIssue({
        code: "custom",
        path: ["SMTP_USER"],
        message: "set both SMTP_USER and SMTP_PASS, or neither",
      });
    }
    if (env.NODE_ENV === "production" && !env.APP_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["APP_URL"],
        message: "is required in production (your site's https:// address)",
      });
    }
    if (live) {
      if (!(hasSmtpUser && hasSmtpPass)) {
        ctx.addIssue({
          code: "custom",
          path: ["SMTP_USER"],
          message: "email (SMTP) is required in production for password reset",
        });
      }
      if (env.APP_URL && !env.APP_URL.startsWith("https://")) {
        ctx.addIssue({
          code: "custom",
          path: ["APP_URL"],
          message: "must be your site's https:// address in production",
        });
      }
    }
    if (env.NODE_ENV === "production" && env.MONGODB_URI.includes("tls=false")) {
      ctx.addIssue({
        code: "custom",
        path: ["MONGODB_URI"],
        message: "TLS must not be disabled in production",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

const LOCALHOST_URL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export function isLocalPreview(env: {
  APP_URL?: string | undefined;
  VERCEL?: string | undefined;
}): boolean {
  return !env.VERCEL && Boolean(env.APP_URL && LOCALHOST_URL.test(env.APP_URL));
}

let cached: Env | undefined;

/** Parse a raw environment object. Exported for tests. Never logs values. */
export function parseEnv(raw: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    // Only variable names and reasons are printed, never the values.
    const problems = result.error.issues
      .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${problems}\nSee .env.example.`);
  }
  return result.data;
}

export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

export function isGoogleAuthEnabled(): boolean {
  const env = getEnv();
  return Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
}

export function isEmailEnabled(): boolean {
  const env = getEnv();
  return Boolean(env.SMTP_USER && env.SMTP_PASS);
}

/** Base address for links in emails. Never built from the request's Host header. */
export function appUrl(): string {
  return getEnv().APP_URL ?? "http://localhost:3000";
}
