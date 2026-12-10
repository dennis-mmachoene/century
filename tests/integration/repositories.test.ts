/**
 * Repository tests against a real MongoDB. They check the actual query
 * filters (ownership, soft delete, idempotent inserts), which mocks can't.
 *
 * Runs when MONGODB_TEST_URI is set (CI starts a mongo:7 container).
 * Each run uses its own throwaway database and drops it afterwards.
 */
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const uri = process.env.MONGODB_TEST_URI;

describe.skipIf(!uri)("repositories on a real database", () => {
  const dbName = `century_test_${randomBytes(4).toString("hex")}`;
  let sets: typeof import("@/lib/repositories/sets.repository");
  let users: typeof import("@/lib/repositories/users.repository");
  let tokens: typeof import("@/lib/repositories/tokens.repository");
  let settings: typeof import("@/features/settings/service");
  let client: typeof import("@/lib/db/client");
  let alice: string;
  let bob: string;

  const newId = () => randomBytes(12).toString("hex");
  const day = "2026-12-10";
  const at = new Date("2026-12-10T08:00:00Z");

  beforeAll(async () => {
    Object.assign(process.env, {
      MONGODB_URI: uri,
      MONGODB_DB: dbName,
      AUTH_SECRET: "x".repeat(40),
      NODE_ENV: "test",
    });
    sets = await import("@/lib/repositories/sets.repository");
    users = await import("@/lib/repositories/users.repository");
    tokens = await import("@/lib/repositories/tokens.repository");
    settings = await import("@/features/settings/service");
    client = await import("@/lib/db/client");
    const a = await users.createPasswordUser({ name: "A", email: "a@x.test", passwordHash: "h" });
    const b = await users.createPasswordUser({ name: "B", email: "b@x.test", passwordHash: "h" });
    if (!a.ok || !b.ok) throw new Error("setup failed");
    alice = a.id;
    bob = b.id;
  });

  afterAll(async () => {
    if (!client) return;
    await (await client.getDb()).dropDatabase();
    await client.closeMongoClient();
  });

  it("refuses a second account with the same email", async () => {
    expect(
      await users.createPasswordUser({ name: "A2", email: "a@x.test", passwordHash: "h" }),
    ).toEqual({ ok: false, reason: "email_taken" });
  });

  it("logging the same set id twice stores it once", async () => {
    const id = newId();
    const first = await sets.insertSet({
      id,
      userId: alice,
      reps: 10,
      localDate: day,
      createdAt: at,
    });
    const retry = await sets.insertSet({
      id,
      userId: alice,
      reps: 10,
      localDate: day,
      createdAt: at,
    });
    expect(first).toMatchObject({ ok: true, created: true });
    expect(retry).toMatchObject({ ok: true, created: false });
    const { sets: today } = await sets.findSetsForDay(alice, day);
    expect(today.filter((s) => s.id === id)).toHaveLength(1);
  });

  it("someone else's set id can't be reused, read, edited or deleted", async () => {
    const id = newId();
    await sets.insertSet({ id, userId: alice, reps: 20, localDate: day, createdAt: at });
    expect(
      await sets.insertSet({ id, userId: bob, reps: 99, localDate: day, createdAt: at }),
    ).toEqual({ ok: false, reason: "id_conflict" });
    expect(await sets.updateSetReps(bob, id, 99)).toBeNull();
    expect(await sets.softDeleteSet(bob, id)).toBeNull();
    expect((await sets.findSetsForDay(bob, day)).sets).toHaveLength(0);
    const mine = (await sets.findSetsForDay(alice, day)).sets.find((s) => s.id === id);
    expect(mine?.reps).toBe(20);
  });

  it("a deleted set disappears from lists and totals, and undo brings it back", async () => {
    const id = newId();
    await sets.insertSet({ id, userId: alice, reps: 7, localDate: "2026-12-01", createdAt: at });
    const total = async () =>
      (await sets.findDailyTotals(alice)).find((d) => d.localDate === "2026-12-01")?.total ?? 0;
    expect(await total()).toBe(7);
    expect(await sets.softDeleteSet(alice, id)).not.toBeNull();
    expect(await total()).toBe(0);
    expect(await sets.updateSetReps(alice, id, 8)).toBeNull();
    expect(await sets.restoreSet(alice, id)).toMatchObject({ id, reps: 7 });
    expect(await total()).toBe(7);
    expect(await sets.restoreSet(alice, id)).toBeNull();
  });

  it("an email link works once, and never after it expires", async () => {
    const live = await tokens.createToken(alice, "reset", 60_000);
    expect(await tokens.consumeToken(live, "verify")).toBeNull();
    expect(await tokens.consumeToken(live, "reset")).toBe(alice);
    expect(await tokens.consumeToken(live, "reset")).toBeNull();
    const old = await tokens.createToken(alice, "reset", 1_000, new Date("2020-01-01"));
    expect(await tokens.consumeToken(old, "reset")).toBeNull();
  });

  it("Google claiming an unconfirmed email removes the old password", async () => {
    const made = await users.createPasswordUser({
      name: "S",
      email: "squat@x.test",
      passwordHash: "attacker",
    });
    if (!made.ok) throw new Error("setup failed");
    await users.claimUnverifiedAccount("squat@x.test");
    expect(await users.getPasswordHash(made.id)).toBeNull();
    expect((await users.getUserProfile(made.id))?.emailVerified).toBe(true);
  });

  it("a confirmed account keeps its password when Google signs in", async () => {
    await users.markEmailVerified(bob);
    await users.claimUnverifiedAccount("b@x.test");
    expect(await users.getPasswordHash(bob)).toBe("h");
  });

  it("deleting an account erases only that person's data", async () => {
    await sets.insertSet({ id: newId(), userId: bob, reps: 5, localDate: day, createdAt: at });
    await tokens.createToken(alice, "verify", 60_000);
    expect(await settings.deleteAccount(alice)).toBe(true);
    expect(await users.getUserProfile(alice)).toBeNull();
    expect(await sets.findAllSets(alice)).toHaveLength(0);
    expect(await sets.findAllSets(bob)).toHaveLength(1);
  });
});
