import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const base = {
  NODE_ENV: "development",
  MONGODB_URI: "mongodb+srv://user:pass@cluster0.example.mongodb.net",
  AUTH_SECRET: "x".repeat(32),
} as NodeJS.ProcessEnv;

describe("parseEnv", () => {
  it("accepts a minimal dev config and applies defaults", () => {
    const env = parseEnv(base);
    expect(env.MONGODB_DB).toBe("century");
    expect(env.AUTH_GOOGLE_ID).toBeUndefined();
  });

  it("fails fast when a required variable is missing", () => {
    const { MONGODB_URI: _omit, ...rest } = base;
    expect(() => parseEnv(rest)).toThrow(/MONGODB_URI/);
  });

  it("rejects a short AUTH_SECRET", () => {
    expect(() => parseEnv({ ...base, AUTH_SECRET: "short" })).toThrow(/AUTH_SECRET/);
  });

  it("rejects a non-mongo URI", () => {
    expect(() => parseEnv({ ...base, MONGODB_URI: "postgres://x" })).toThrow(/MONGODB_URI/);
  });

  it("requires Google id and secret together", () => {
    expect(() => parseEnv({ ...base, AUTH_GOOGLE_ID: "id" })).toThrow(/AUTH_GOOGLE_ID/);
    const env = parseEnv({ ...base, AUTH_GOOGLE_ID: "id", AUTH_GOOGLE_SECRET: "secret" });
    expect(env.AUTH_GOOGLE_SECRET).toBe("secret");
  });

  it("treats empty strings as unset", () => {
    const env = parseEnv({ ...base, AUTH_GOOGLE_ID: "", AUTH_GOOGLE_SECRET: "" });
    expect(env.AUTH_GOOGLE_ID).toBeUndefined();
  });

  it("treats blank URLs copied from .env.example as unset", () => {
    const env = parseEnv({
      ...base,
      AUTH_URL: "",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
    });
    expect(env.UPSTASH_REDIS_REST_URL).toBeUndefined();
    expect(env.AUTH_URL).toBeUndefined();
  });

  it("still rejects a malformed URL", () => {
    expect(() => parseEnv({ ...base, AUTH_URL: "not a url" })).toThrow(/AUTH_URL/);
  });

  it("requires Upstash in production", () => {
    expect(() => parseEnv({ ...base, NODE_ENV: "production" })).toThrow(/Upstash/);
    const env = parseEnv({
      ...base,
      NODE_ENV: "production",
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "token",
    });
    expect(env.NODE_ENV).toBe("production");
  });

  it("refuses tls=false in production", () => {
    expect(() =>
      parseEnv({
        ...base,
        NODE_ENV: "production",
        MONGODB_URI: `${base.MONGODB_URI}/?tls=false`,
        UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
    ).toThrow(/TLS/);
  });

  it("never includes secret values in the error message", () => {
    const secret = "super-secret-value";
    try {
      parseEnv({ ...base, AUTH_SECRET: secret });
    } catch (err) {
      expect(String(err)).not.toContain(secret);
    }
  });
});
