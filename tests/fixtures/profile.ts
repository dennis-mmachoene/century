import type { UserProfile } from "@/lib/repositories/users.repository";

/** A complete user profile for tests; override only what a test cares about. */
export function profileFixture(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: "65a1b2c3d4e5f60718293a4b",
    name: "N",
    email: "n@example.com",
    image: null,
    timezone: "Africa/Johannesburg",
    timezoneConfirmed: true,
    dailyTarget: 100,
    targetHistory: [],
    emailVerified: true,
    hasPassword: true,
    passwordChangedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}
