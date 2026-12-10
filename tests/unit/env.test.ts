import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const base = {
  NODE_ENV: "development",
  MONGODB_URI: "mongodb+srv://user:pass@cluster0.example.mongodb.net",
  AUTH_SECRET: "x".repeat(32),
} as NodeJS.ProcessEnv;

const prodExtras = {
  NODE_ENV: "production",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "token",
  APP_URL: "https://century.example",
  SMTP_USER: "openair.mailer@gmail.com",
  SMTP_PASS: "app-password",
} as const;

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
    const env = parseEnv({ ...base, ...prodExtras });
    expect(env.NODE_ENV).toBe("production");
  });

  it("requires email and an https APP_URL in production", () => {
    const { SMTP_PASS: _p, ...noSmtp } = prodExtras;
    expect(() => parseEnv({ ...base, ...noSmtp, SMTP_USER: undefined })).toThrow(/SMTP/);
    expect(() => parseEnv({ ...base, ...prodExtras, APP_URL: "http://century.app" })).toThrow(
      /APP_URL/,
    );
  });

  it("strips a trailing slash from APP_URL", () => {
    expect(parseEnv({ ...base, APP_URL: "https://century.app/" }).APP_URL).toBe(
      "https://century.app",
    );
  });

  it("relaxes production checks only for a build running on localhost, never on Vercel", () => {
    const local = { ...base, NODE_ENV: "production" as const, APP_URL: "http://localhost:3100" };
    expect(parseEnv(local).NODE_ENV).toBe("production");
    expect(() => parseEnv({ ...local, VERCEL: "1" })).toThrow(/Upstash/);
    expect(() => parseEnv({ ...base, NODE_ENV: "production" })).toThrow(/APP_URL/);
    expect(() => parseEnv({ ...local, APP_URL: "http://localhost.evil.com" })).toThrow(/Upstash/);
  });

  it("refuses tls=false in production", () => {
    expect(() =>
      parseEnv({
        ...base,
        ...prodExtras,
        MONGODB_URI: `${base.MONGODB_URI}/?tls=false`,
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

describe("isLocalPreview", () => {
  it("is true only for a localhost APP_URL outside Vercel", async () => {
    const { isLocalPreview } = await import("@/lib/env");
    expect(isLocalPreview({ APP_URL: "http://localhost:3100" })).toBe(true);
    expect(isLocalPreview({ APP_URL: "http://localhost:3100", VERCEL: "1" })).toBe(false);
    expect(isLocalPreview({ APP_URL: "https://century.example" })).toBe(false);
    expect(isLocalPreview({})).toBe(false);
  });
});
