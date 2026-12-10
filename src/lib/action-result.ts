/**
 * The one shape every Server Action returns.
 * Messages are written for people. They never include stack traces,
 * database errors or internal details.
 */

export type ActionErrorCode =
  | "validation"
  | "unauthorized"
  | "not_found"
  | "rate_limited"
  | "conflict"
  | "server_error"
  /** The action needs a fresh sign-in first (e.g. deleting the account). */
  | "reauth_required"
  /** The request never got an answer (offline, connection dropped). Client-side only. */
  | "network"
  /** No answer within the time limit. Client-side only. */
  | "timeout";

export interface ActionError {
  code: ActionErrorCode;
  message: string;
  /** Per-field messages for forms. */
  fieldErrors?: Record<string, string[]>;
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): { ok: false; error: ActionError } {
  return { ok: false, error: fieldErrors ? { code, message, fieldErrors } : { code, message } };
}

/** Makes a relative in-app path safe to redirect to. Anything else becomes the fallback. */
export function safeRedirectPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.length > 512) return fallback;
  return value;
}
