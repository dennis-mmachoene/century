import "server-only";
import { headers } from "next/headers";

/**
 * Server error logging. One JSON line per event, easy to search in Vercel's
 * logs and to match with a user report through the request id.
 *
 * Never logs error messages, request bodies, emails or ids: database errors
 * can quote the values that caused them. Only the error's type and code.
 */

async function requestId(): Promise<string | undefined> {
  try {
    const h = await headers();
    return h.get("x-request-id") ?? h.get("x-vercel-id") ?? undefined;
  } catch {
    return undefined; // Outside a request (e.g. after() or start-up).
  }
}

function describe(err: unknown): { type?: string; code?: string | number } {
  if (!err || typeof err !== "object") return {};
  const e = err as { name?: unknown; code?: unknown; codeName?: unknown; type?: unknown };
  const type = [e.type, e.codeName, e.name].find((v) => typeof v === "string") as
    string | undefined;
  const code = typeof e.code === "string" || typeof e.code === "number" ? e.code : undefined;
  return { type, code };
}

export async function logError(scope: string, event: string, err?: unknown): Promise<void> {
  console.error(
    JSON.stringify({
      level: "error",
      scope,
      event,
      ...describe(err),
      requestId: await requestId(),
      at: new Date().toISOString(),
    }),
  );
}
