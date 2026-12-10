import "server-only";
import { createHmac } from "node:crypto";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getEnv } from "@/lib/env";

/**
 * Rate limiting.
 *
 * Production uses Upstash Redis, so limits are shared across all Vercel
 * function instances. Local dev without Upstash keys falls back to an
 * in-memory limiter (per process), which is fine for one dev server.
 *
 * Keys are HMAC-SHA-256 hashed with AUTH_SECRET, so raw emails and IPs are
 * never stored in Redis, and someone with Redis access can't test guesses.
 *
 * If Upstash is slow or down, sign-in style buckets refuse the request
 * ("temporarily unavailable"), and the write bucket lets it through.
 */

/** Upstash gets this long to answer before we treat it as unavailable. */
const LIMITER_TIMEOUT_MS = 1500;

interface BucketConfig {
  limit: number;
  window: Duration;
  windowMs: number;
  /** If the limiter itself fails, block (true) or allow (false) the request. */
  failClosed: boolean;
}

export const RATE_LIMITS = {
  /** Login attempts against one email address. Brute-force guard. */
  signInEmail: { limit: 5, window: "15 m", windowMs: 15 * 60_000, failClosed: true },
  /** Login attempts from one IP across all emails. Credential-stuffing guard. */
  signInIp: { limit: 20, window: "15 m", windowMs: 15 * 60_000, failClosed: true },
  /** New accounts from one IP. */
  signUpIp: { limit: 5, window: "1 h", windowMs: 60 * 60_000, failClosed: true },
  /** Password-reset and verification emails to one address. Stops inbox flooding. */
  emailSendAddress: { limit: 3, window: "1 h", windowMs: 60 * 60_000, failClosed: true },
  /** Password-reset and verification emails requested from one IP. */
  emailSendIp: { limit: 10, window: "1 h", windowMs: 60 * 60_000, failClosed: true },
  /** Password checks before deleting an account, per user. */
  reauth: { limit: 5, window: "15 m", windowMs: 15 * 60_000, failClosed: true },
  /** Writes (log, edit, delete sets; settings) per user. */
  write: { limit: 60, window: "1 m", windowMs: 60_000, failClosed: false },
} as const satisfies Record<string, BucketConfig>;

export type RateLimitBucket = keyof typeof RATE_LIMITS;

/**
 * `limited`: too many attempts. `unavailable`: the limiter couldn't answer
 * and this bucket fails closed. Callers show different messages for each.
 */
export type RateLimitResult =
  { success: true } | { success: false; reason: "limited" | "unavailable" };

function hashKey(value: string): string {
  return createHmac("sha256", getEnv().AUTH_SECRET).update(value).digest("hex").slice(0, 32);
}

// ---------- Upstash ----------

let upstash: Map<RateLimitBucket, Ratelimit> | null | undefined;

function getUpstashLimiters(): Map<RateLimitBucket, Ratelimit> | null {
  if (upstash !== undefined) return upstash;
  const env = getEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    upstash = null;
    return upstash;
  }
  const redis = new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
  upstash = new Map(
    (Object.keys(RATE_LIMITS) as RateLimitBucket[]).map((bucket) => {
      const cfg = RATE_LIMITS[bucket];
      return [
        bucket,
        new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(cfg.limit, cfg.window),
          prefix: `century:rl:${bucket}`,
          analytics: false,
          timeout: LIMITER_TIMEOUT_MS,
        }),
      ];
    }),
  );
  return upstash;
}

// ---------- In-memory fallback (dev and tests only) ----------

const memory = new Map<string, number[]>();

export function memoryLimit(
  bucket: RateLimitBucket,
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  const cfg = RATE_LIMITS[bucket];
  const id = `${bucket}:${key}`;
  const recent = (memory.get(id) ?? []).filter((t) => now - t < cfg.windowMs);
  memory.set(id, recent);
  if (recent.length >= cfg.limit) return { success: false, reason: "limited" };
  recent.push(now);
  return { success: true };
}

/** Test helper. */
export function resetMemoryLimits(): void {
  memory.clear();
}

// ---------- Public API ----------

export async function rateLimit(bucket: RateLimitBucket, rawKey: string): Promise<RateLimitResult> {
  const key = hashKey(rawKey);
  const limiters = getUpstashLimiters();
  if (!limiters) return memoryLimit(bucket, key);
  const limiter = limiters.get(bucket);
  return limiter ? checkUpstash(limiter, bucket, key) : unavailable(bucket);
}

async function checkUpstash(
  limiter: Ratelimit,
  bucket: RateLimitBucket,
  key: string,
): Promise<RateLimitResult> {
  try {
    const res = await limiter.limit(key);
    // On timeout Upstash answers "success" with reason "timeout": that is not a real check.
    if (res.reason === "timeout") return unavailable(bucket);
    return res.success ? { success: true } : { success: false, reason: "limited" };
  } catch {
    return unavailable(bucket);
  }
}

function unavailable(bucket: RateLimitBucket): RateLimitResult {
  console.warn(`[rate-limit] limiter unavailable for bucket "${bucket}"`);
  return RATE_LIMITS[bucket].failClosed
    ? { success: false, reason: "unavailable" }
    : { success: true };
}

/**
 * The visitor's IP address, as reported by the hosting platform.
 *
 * Century is deployed on Vercel, which sets `x-real-ip` and `x-forwarded-for`
 * itself and overwrites any value the visitor sends, so they can be trusted
 * there. Behind another proxy, check that it does the same before relying on
 * the IP buckets. Requests with no address share one "unknown" bucket, which
 * fills quickly: that is deliberate (it fails safe, not open).
 */
export function clientIpFrom(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first || "unknown";
}

/** User-facing text for a refused attempt. */
export function rateLimitMessage(result: { reason: "limited" | "unavailable" }): string {
  return result.reason === "unavailable"
    ? "This is temporarily unavailable. Please try again in a few minutes."
    : "Too many attempts. Please wait a few minutes and try again.";
}
