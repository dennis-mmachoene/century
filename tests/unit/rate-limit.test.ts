import { beforeEach, describe, expect, it } from "vitest";
import {
  clientIpFrom,
  memoryLimit,
  RATE_LIMITS,
  resetMemoryLimits,
} from "@/lib/security/rate-limit";

describe("memoryLimit", () => {
  beforeEach(() => resetMemoryLimits());

  it("blocks after the limit and reports when to retry", () => {
    const { limit, windowMs } = RATE_LIMITS.signInEmail;
    const t0 = 1_000_000;
    for (let i = 0; i < limit; i++) {
      expect(memoryLimit("signInEmail", "k", t0 + i).success).toBe(true);
    }
    const blocked = memoryLimit("signInEmail", "k", t0 + limit);
    expect(blocked.success).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // After the window passes, attempts are allowed again.
    expect(memoryLimit("signInEmail", "k", t0 + windowMs + 1).success).toBe(true);
  });

  it("keeps keys and buckets separate", () => {
    const { limit } = RATE_LIMITS.signInEmail;
    for (let i = 0; i < limit; i++) memoryLimit("signInEmail", "a");
    expect(memoryLimit("signInEmail", "a").success).toBe(false);
    expect(memoryLimit("signInEmail", "b").success).toBe(true);
    expect(memoryLimit("signInIp", "a").success).toBe(true);
  });
});

describe("clientIpFrom", () => {
  it("uses the first x-forwarded-for entry", () => {
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe(
      "203.0.113.5",
    );
  });
  it("falls back safely", () => {
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });
});
