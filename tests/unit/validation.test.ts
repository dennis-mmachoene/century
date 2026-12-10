import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema } from "@/features/auth/schemas";
import { safeRedirectPath } from "@/lib/action-result";
import { toObjectId } from "@/lib/db/ids";
import { isValidTimeZone } from "@/lib/validation/common";

describe("signUpSchema", () => {
  const valid = { name: "Dennis", email: " Dennis@Example.COM ", password: "correct horse" };

  it("normalises email to trimmed lower case", () => {
    const r = signUpSchema.parse(valid);
    expect(r.email).toBe("dennis@example.com");
  });

  it("rejects unknown fields", () => {
    expect(signUpSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false);
  });

  it("rejects NoSQL operator objects in place of strings", () => {
    expect(signUpSchema.safeParse({ ...valid, email: { $ne: null } }).success).toBe(false);
  });

  it("requires at least 10 characters and at most 72 bytes", () => {
    expect(signUpSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
    // 24 emoji = 96 bytes, over bcrypt's limit even though it's only 24 characters.
    expect(signUpSchema.safeParse({ ...valid, password: "💪".repeat(24) }).success).toBe(false);
  });

  it("validates the timezone", () => {
    expect(signUpSchema.safeParse({ ...valid, timezone: "Africa/Johannesburg" }).success).toBe(
      true,
    );
    expect(signUpSchema.safeParse({ ...valid, timezone: "Mars/Olympus" }).success).toBe(false);
  });

  it("rejects names with markup characters", () => {
    expect(signUpSchema.safeParse({ ...valid, name: "<script>" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, name: "Mmachoene Ramara" }).success).toBe(true);
  });
});

describe("signInSchema", () => {
  it("rejects operator objects", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: { $gt: "" } }).success).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it("allows in-app paths", () => {
    expect(safeRedirectPath("/history?month=2026-12")).toBe("/history?month=2026-12");
  });
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", 42, undefined])(
    "blocks %s",
    (v) => {
      expect(safeRedirectPath(v)).toBe("/dashboard");
    },
  );
});

describe("toObjectId", () => {
  it("accepts a 24-char hex string", () => {
    expect(toObjectId("65a1b2c3d4e5f60718293a4b")?.toHexString()).toBe("65a1b2c3d4e5f60718293a4b");
  });
  it.each([{ $ne: null }, "not-an-id", "", null, 123])("rejects %s", (v) => {
    expect(toObjectId(v)).toBeNull();
  });
});

describe("isValidTimeZone", () => {
  it("accepts IANA names and rejects junk", () => {
    expect(isValidTimeZone("America/New_York")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});
