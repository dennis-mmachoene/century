import { NextResponse, type NextRequest } from "next/server";
import { getActiveUserId } from "@/features/auth/server/session";
import { buildCsvExport, buildJsonExport } from "@/features/export/build";
import { findAllSets } from "@/lib/repositories/sets.repository";
import { findLinkedProviders, getUserProfile } from "@/lib/repositories/users.repository";
import { rateLimit } from "@/lib/security/rate-limit";
import { logError } from "@/lib/log";

/**
 * "Download my data": GET /api/export?format=json (everything) or csv (sets).
 * Only ever returns the signed-in user's own data.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";
  try {
    const userId = await getActiveUserId();
    if (!userId) return NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 });
    const limited = await rateLimit("write", userId);
    if (!limited.success) {
      return NextResponse.json({ error: { code: "rate_limited" } }, { status: 429 });
    }

    const [user, sets, providers] = await Promise.all([
      getUserProfile(userId),
      findAllSets(userId),
      findLinkedProviders(userId),
    ]);
    if (!user) return NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 });

    const now = new Date();
    const day = now.toISOString().slice(0, 10);
    const body =
      format === "csv" ? buildCsvExport(sets) : buildJsonExport(user, providers, sets, now);
    return new Response(body, {
      headers: {
        "Content-Type": format === "csv" ? "text/csv; charset=utf-8" : "application/json",
        "Content-Disposition": `attachment; filename="century-${format === "csv" ? "sets" : "data"}-${day}.${format}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    void logError("export", "failed", err);
    return NextResponse.json({ error: { code: "server_error" } }, { status: 500 });
  }
}
