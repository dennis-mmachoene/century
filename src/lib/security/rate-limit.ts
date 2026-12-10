import "server-only";
import { createHash } from "node:crypto";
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
 * Keys are SHA-256 hashed, so raw emails and IPs are never stored in Redis.
 */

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
  /** Writes (log, edit, delete sets; settings) per user. */
  write: { limit: 60, window: "1 m", windowMs: 60_000, failClosed: false },
} as const satisfies Record<string, BucketConfig>;

export type RateLimitBucket = keyof typeof RATE_LIMITS;

export interface RateLimitResult {
  success: boolean;
  retryAfterSeconds: number;
}

function hashKey(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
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
  if (recent.length >= cfg.limit) {
    const oldest = recent[0] ?? now;
    memory.set(id, recent);
    return { success: false, retryAfterSeconds: Math.ceil((oldest + cfg.windowMs - now) / 1000) };
  }
  recent.push(now);
  memory.set(id, recent);
  return { success: true, retryAfterSeconds: 0 };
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
  if (!limiter) return { success: false, retryAfterSeconds: 60 };
  try {
    const res = await limiter.limit(key);
    return {
      success: res.success,
      retryAfterSeconds: res.success ? 0 : Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)),
    };
  } catch {
    console.warn(`[rate-limit] limiter unavailable for bucket "${bucket}"`);
    return RATE_LIMITS[bucket].failClosed
      ? { success: false, retryAfterSeconds: 60 }
      : { success: true, retryAfterSeconds: 0 };
  }
}

/** Best-effort client IP. Vercel sets x-forwarded-for; the first entry is the client. */
export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || headers.get("x-real-ip") || "unknown";
}
