import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ appUrl: () => "https://century.example" }));
vi.mock("@/lib/email/mailer", () => ({ sendEmail: vi.fn(async () => true) }));
vi.mock("@/lib/repositories/tokens.repository", () => ({
  createToken: vi.fn(async () => "T".repeat(43)),
  consumeToken: vi.fn(),
  deleteTokensForUser: vi.fn(),
}));
vi.mock("@/lib/repositories/users.repository", () => ({
  findUserByEmail: vi.fn(),
  getUserProfile: vi.fn(),
  markEmailVerified: vi.fn(async () => true),
  setPasswordFromReset: vi.fn(async () => true),
}));
vi.mock("@/features/auth/server/password", () => ({
  hashPassword: vi.fn(async (p: string) => `hash:${p}`),
}));

const flows = await import("@/features/auth/server/email-flows");
const mailer = await import("@/lib/email/mailer");
const tokens = await import("@/lib/repositories/tokens.repository");
const users = await import("@/lib/repositories/users.repository");

const USER = "65a1b2c3d4e5f60718293a4b";

beforeEach(() => vi.clearAllMocks());

describe("sendPasswordReset", () => {
  it("sends nothing for an unknown email", async () => {
    vi.mocked(users.findUserByEmail).mockResolvedValue(null);
    await flows.sendPasswordReset("nobody@example.com");
    expect(tokens.createToken).not.toHaveBeenCalled();
    expect(mailer.sendEmail).not.toHaveBeenCalled();
  });

  it("emails a 30-minute link built from APP_URL, never the request host", async () => {
    vi.mocked(users.findUserByEmail).mockResolvedValue({
      id: USER,
      name: "Dennis",
      email: "d@example.com",
      emailVerified: true,
    });
    await flows.sendPasswordReset("d@example.com");
    expect(tokens.createToken).toHaveBeenCalledWith(USER, "reset", 30 * 60 * 1000);
    const sent = vi.mocked(mailer.sendEmail).mock.calls[0]?.[0];
    expect(sent?.to).toBe("d@example.com");
    expect(sent?.text).toContain(`https://century.example/reset-password?token=${"T".repeat(43)}`);
  });
});

describe("resetPassword", () => {
  it("rejects an unknown, used or expired link", async () => {
    vi.mocked(tokens.consumeToken).mockResolvedValue(null);
    expect(await flows.resetPassword("x".repeat(43), "new-password-123")).toBe(false);
    expect(users.setPasswordFromReset).not.toHaveBeenCalled();
  });

  it("sets the new password and cancels every other link", async () => {
    vi.mocked(tokens.consumeToken).mockResolvedValue(USER);
    expect(await flows.resetPassword("x".repeat(43), "new-password-123")).toBe(true);
    expect(tokens.consumeToken).toHaveBeenCalledWith("x".repeat(43), "reset");
    expect(users.setPasswordFromReset).toHaveBeenCalledWith(USER, "hash:new-password-123");
    expect(tokens.deleteTokensForUser).toHaveBeenCalledWith(USER);
  });
});

describe("verifyEmail", () => {
  it("only accepts a confirm link (not a reset link)", async () => {
    vi.mocked(tokens.consumeToken).mockResolvedValue(USER);
    expect(await flows.verifyEmail("x".repeat(43))).toBe(true);
    expect(tokens.consumeToken).toHaveBeenCalledWith("x".repeat(43), "verify");
    expect(users.markEmailVerified).toHaveBeenCalledWith(USER);
  });
});
