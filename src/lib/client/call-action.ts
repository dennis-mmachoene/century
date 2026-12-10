import type { ActionResult } from "@/lib/action-result";

/**
 * Calls a Server Action from the browser and ALWAYS resolves to an
 * ActionResult, never throws:
 * - a thrown error (offline, dropped connection, framework error) becomes
 *   `network` with one fixed, human message (the raw error text is never shown);
 * - no answer within `timeoutMs` becomes `timeout`.
 */

export const NETWORK_MESSAGE = "Couldn't reach Century. Check your connection and try again.";
export const TIMEOUT_MESSAGE = "Century is taking too long to answer. Please try again.";

export const DEFAULT_TIMEOUT_MS = 10_000;

export async function callAction<T>(
  action: () => Promise<ActionResult<T>>,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<ActionResult<T>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<ActionResult<T>>((resolve) => {
    timer = setTimeout(
      () => resolve({ ok: false, error: { code: "timeout", message: TIMEOUT_MESSAGE } }),
      timeoutMs,
    );
  });
  try {
    return await Promise.race([
      action().catch((): ActionResult<T> => ({
        ok: false,
        error: { code: "network", message: NETWORK_MESSAGE },
      })),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** True for failures worth retrying with the same input (only safe for idempotent calls). */
export function isTransient(res: ActionResult<unknown>): boolean {
  return !res.ok && (res.error.code === "network" || res.error.code === "timeout");
}
