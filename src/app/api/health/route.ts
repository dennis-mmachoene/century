import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { logError } from "@/lib/log";

/**
 * Health check for an uptime monitor: is the app up, and can it reach the
 * database within a second? Reveals nothing else.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const db = await getDb();
    await Promise.race([
      db.command({ ping: 1 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1000)),
    ]);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    void logError("health", "database ping failed", err);
    return NextResponse.json(
      { ok: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
