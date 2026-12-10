/**
 * A new MongoDB-style id (24 hex characters) made in the browser when you tap.
 * Sending the same id again is how a retry avoids creating a second set.
 */
export function newSetId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
