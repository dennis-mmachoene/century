/**
 * Sets tapped while the session had expired. They're kept in this browser tab
 * (sessionStorage), and logged once you're signed back in, with the same ids,
 * so they can never be logged twice. They belong to one account and expire
 * after an hour.
 */

const KEY = "century:pending-sets";
const MAX_AGE_MS = 60 * 60 * 1000;

export interface PendingSet {
  id: string;
  reps: number;
  userId: string;
  at: number;
}

function read(): PendingSet[] {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list as PendingSet[]) : [];
  } catch {
    return [];
  }
}

export function addPending(item: Omit<PendingSet, "at">): void {
  try {
    const list = read().filter((p) => p.id !== item.id);
    list.push({ ...item, at: Date.now() });
    window.sessionStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable: the set can't be kept, the error toast already said so.
  }
}

/** Removes and returns this account's recent pending sets. */
export function takePending(userId: string): PendingSet[] {
  const now = Date.now();
  const all = read();
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return all.filter(
    (p) =>
      p.userId === userId &&
      now - p.at < MAX_AGE_MS &&
      typeof p.id === "string" &&
      /^[a-f0-9]{24}$/i.test(p.id) &&
      Number.isInteger(p.reps),
  );
}
