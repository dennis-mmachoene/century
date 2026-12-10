import { describe, expect, it, vi } from "vitest";
import { profileFixture } from "../fixtures/profile";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/repositories/users.repository", () => ({ getUserProfile: vi.fn() }));

const { isSessionRevoked } = await import("@/features/auth/server/session");
const { passwordResetEmail } = await import("@/lib/email/templates");
const { resetPasswordSchema } = await import("@/features/auth/schemas");

describe("isSessionRevoked", () => {
  const changed = new Date("2026-12-10T12:00:00Z");
  const at = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

  it("keeps sessions when the password never changed", () => {
    expect(isSessionRevoked({ userId: "u", authTime: null }, profileFixture())).toBe(false);
  });

  it("ends sessions that started before a password change", () => {
    const user = profileFixture({ passwordChangedAt: changed });
    expect(isSessionRevoked({ userId: "u", authTime: at("2026-12-10T11:59:00Z") }, user)).toBe(
      true,
    );
    expect(isSessionRevoked({ userId: "u", authTime: null }, user)).toBe(true);
    expect(isSessionRevoked({ userId: "u", authTime: at("2026-12-10T12:01:00Z") }, user)).toBe(
      false,
    );
  });
});

describe("email templates", () => {
  it("escapes names in the HTML version", () => {
    const email = passwordResetEmail("a@b.co", '<img src=x onerror="1">', "https://x.test/r?t=1");
    expect(email.html).not.toContain("<img");
    expect(email.html).toContain("&lt;img");
    expect(email.text).toContain("https://x.test/r?t=1");
  });
});

describe("resetPasswordSchema", () => {
  const token = "a".repeat(43);
  it("needs a well-formed token and matching passwords", () => {
    const good = { token, password: "long-enough-1", confirm: "long-enough-1" };
    expect(resetPasswordSchema.safeParse(good).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ ...good, confirm: "different-1" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ ...good, token: "short" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ ...good, token: { $ne: null } }).success).toBe(false);
  });
});
