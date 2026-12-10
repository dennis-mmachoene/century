"use client";

import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { NumberStepper } from "@/components/ui/number-stepper";
import { ToastProvider, useToast } from "@/components/ui/toast";
import {
  deleteSetAction,
  editSetAction,
  logSetAction,
  restoreSetAction,
} from "@/features/sets/actions";
import { saveDetectedTimezoneAction } from "@/features/settings/actions";
import type { ActionResult } from "@/lib/action-result";
import { callAction, isTransient } from "@/lib/client/call-action";
import { newSetId } from "@/lib/client/ids";
import { useOnline } from "@/lib/hooks/use-online";
import { msUntilLocalMidnight } from "@/lib/time/local-date";
import { MAX_REPS, MIN_REPS } from "@/features/sets/schemas";
import { alreadyCelebrated, fireConfetti, markCelebrated } from "../celebrate";
import { deriveStats } from "../derive";
import { addPending, takePending } from "../pending";
import type { DashboardData, LoggedSet } from "../types";
import { HeroRing } from "./hero-ring";
import { QuickAdd } from "./quick-add";
import { StatsGrid } from "./stats-grid";
import { StreakWeek } from "./streak-week";
import { TodayTimeline } from "./today-timeline";

/**
 * Interactive dashboard.
 *
 * Every change shows on screen at once, then is saved with a Server Action.
 * - Each new set gets its id in the browser when you tap, so retrying a save
 *   can never create a second set. Network blips are retried automatically.
 * - Anything that still fails is undone on screen with a clear message.
 * - If your session has ended, you're sent to sign in and the set is logged
 *   when you come back.
 * - The page refreshes its data at local midnight, when you return to the tab,
 *   and when the connection comes back.
 */
export function DashboardView({ data }: { data: DashboardData }) {
  return (
    <ToastProvider
      announceSuccess={false}
      bottomOffsetClass="bottom-[calc(10rem+env(safe-area-inset-bottom))] md:bottom-6"
    >
      <TimezoneSync confirmed={data.timezoneConfirmed} current={data.timezone} />
      <DashboardInner data={data} />
    </ToastProvider>
  );
}

const byTime = (a: LoggedSet, b: LoggedSet) => a.createdAt.localeCompare(b.createdAt);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const RETRY_DELAYS_MS = [0, 1000, 3000];

/**
 * Runs an idempotent action, retrying network failures and timeouts.
 * A "not found" after a retry means an earlier attempt already worked
 * (e.g. the delete landed but its answer was lost), so it counts as success.
 */
async function retrying<T>(
  action: () => Promise<ActionResult<T>>,
): Promise<{ res: ActionResult<T>; alreadyDone: boolean }> {
  let res: ActionResult<T> = { ok: false, error: { code: "network", message: "" } };
  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt++) {
    const delay = RETRY_DELAYS_MS[attempt] ?? 0;
    if (delay) await sleep(delay);
    res = await callAction(action);
    if (!isTransient(res)) {
      return { res, alreadyDone: attempt > 0 && !res.ok && res.error.code === "not_found" };
    }
  }
  return { res, alreadyDone: false };
}

/**
 * New Google accounts start on UTC. The first time the dashboard opens, save
 * the browser's timezone (only if the user never chose one), then reload data.
 */
function TimezoneSync({ confirmed, current }: { confirmed: boolean; current: string }) {
  const router = useRouter();
  const ran = useRef(false);
  useEffect(() => {
    if (confirmed || ran.current) return;
    ran.current = true;
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!detected) return;
    void callAction(() => saveDetectedTimezoneAction({ timezone: detected })).then((res) => {
      if (res.ok && res.data.changed && detected !== current) router.refresh();
    });
  }, [confirmed, current, router]);
  return null;
}

function DashboardInner({ data }: { data: DashboardData }) {
  const toast = useToast();
  const router = useRouter();
  const online = useOnline();
  const reduce = useReducedMotion();
  const [sets, setSets] = useState<LoggedSet[]>(data.todaySets);
  const [editing, setEditing] = useState<{ set: LoggedSet; number: number } | null>(null);
  const [editReps, setEditReps] = useState(10);
  const [deleting, setDeleting] = useState<{ set: LoggedSet; number: number } | null>(null);
  /** After a confirmed delete the row is gone, so focus goes to the list heading. */
  const [focusAfterDelete, setFocusAfterDelete] = useState<string | undefined>();
  const [glow, setGlow] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const celebratedRef = useRef(false);
  const ringRef = useRef<HTMLDivElement>(null);
  /** Set id → promise that resolves true once the server has stored it. */
  const inflight = useRef(new Map<string, Promise<boolean>>());
  /** Ids removed on screen whose delete may not have reached the server yet. */
  const hidden = useRef(new Set<string>());
  const redirecting = useRef(false);

  const total = useMemo(() => sets.reduce((s, x) => s + x.reps, 0), [sets]);
  const stats = useMemo(() => deriveStats(data, total), [data, total]);

  const fail = useCallback(
    (message: string, retry?: () => void) =>
      toast.show(message, retry ? { label: "Retry", onClick: retry } : undefined, "error"),
    [toast],
  );

  // Fresh server data (after a refresh) wins, except for sets still saving here.
  useEffect(() => {
    setSets((prev) => {
      const server = data.todaySets.filter((s) => !hidden.current.has(s.id));
      const known = new Set(server.map((s) => s.id));
      const stillSaving = prev.filter((s) => s.saving && !known.has(s.id));
      return [...server, ...stillSaving].sort(byTime);
    });
  }, [data.todaySets]);

  // Keep "today" honest: refresh at local midnight, on return to the tab, and when back online.
  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const midnight = window.setTimeout(
      () => router.refresh(),
      msUntilLocalMidnight(new Date(), data.timezone) + 1000,
    );
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("online", refreshIfVisible);
    return () => {
      window.clearTimeout(midnight);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("online", refreshIfVisible);
    };
  }, [router, data.timezone, data.todayLocalDate]);

  function announce(message: string, newTotal: number) {
    setAnnouncement(`${message}. ${newTotal} of ${data.target} push-ups.`);
  }

  /** Session ended: keep any unsaved taps, then go to sign-in and come back. */
  function signedOut(unsaved: { id: string; reps: number }[] = []) {
    for (const item of unsaved) addPending({ ...item, userId: data.userId });
    if (redirecting.current) return;
    redirecting.current = true;
    fail(
      unsaved.length > 0
        ? "Your session ended. Sign in again and we'll log your set."
        : "Your session ended. Please sign in again.",
    );
    router.push(`/sign-in?callbackUrl=${encodeURIComponent("/dashboard")}`);
  }

  function maybeCelebrate(before: number, after: number) {
    if (before >= data.target || after < data.target) return;
    if (celebratedRef.current || alreadyCelebrated(data.todayLocalDate)) return;
    celebratedRef.current = true;
    markCelebrated(data.todayLocalDate);
    if (reduce) {
      // Reduced motion: no burst, just a gentle glow on the ring.
      setGlow(true);
      window.setTimeout(() => setGlow(false), 1600);
      return;
    }
    const rect = ringRef.current?.getBoundingClientRect();
    const origin = rect
      ? {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        }
      : { x: 0.5, y: 0.4 };
    void fireConfetti(origin);
  }

  /** Saves a set that's already on screen. Resolves true once it's stored. */
  async function persist(id: string, reps: number): Promise<boolean> {
    const { res } = await retrying(() => logSetAction({ id, reps }));
    if (res.ok) {
      setSets((prev) => prev.map((s) => (s.id === id ? { ...s, saving: false } : s)));
      // Logged just after midnight: the server put it on the new day.
      if (res.data.localDate !== data.todayLocalDate) router.refresh();
      return true;
    }
    setSets((prev) => prev.filter((s) => s.id !== id));
    if (res.error.code === "unauthorized") signedOut([{ id, reps }]);
    else fail(`${res.error.message} (+${reps} wasn't saved.)`, () => addSet(reps, id));
    return false;
  }

  function addSet(reps: number, id: string = newSetId()) {
    const before = sets.filter((s) => s.id !== id).reduce((sum, s) => sum + s.reps, 0);
    hidden.current.delete(id);
    setSets((prev) =>
      [
        ...prev.filter((s) => s.id !== id),
        { id, reps, createdAt: new Date().toISOString(), saving: true },
      ].sort(byTime),
    );
    maybeCelebrate(before, before + reps);
    announce(`Logged ${reps}`, before + reps);
    toast.show(`+${reps} logged`, { label: "Undo", onClick: () => void undoAdd(id, reps) });
    const saved = persist(id, reps).finally(() => inflight.current.delete(id));
    inflight.current.set(id, saved);
  }

  // Sets tapped while signed out are logged now, once, with their original ids.
  const replayed = useRef(false);
  useEffect(() => {
    if (replayed.current) return;
    replayed.current = true;
    const items = takePending(data.userId);
    if (items.length === 0) return;
    for (const item of items) addSet(item.reps, item.id);
    const sum = items.reduce((s, p) => s + p.reps, 0);
    toast.show(`Logged ${sum} push-ups from before you signed in.`);
    // addSet and toast are stable enough for a run-once effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.userId]);

  /** Removes a set on the server. Puts it back on screen if that fails. */
  async function deleteOnServer(set: LoggedSet): Promise<boolean> {
    hidden.current.add(set.id);
    setSets((prev) => prev.filter((s) => s.id !== set.id));
    const stored = await (inflight.current.get(set.id) ?? Promise.resolve(true));
    if (!stored) return true; // never reached the server: nothing to delete
    const { res, alreadyDone } = await retrying(() => deleteSetAction({ setId: set.id }));
    if (res.ok || alreadyDone || res.error.code === "not_found") return true;
    hidden.current.delete(set.id);
    setSets((prev) =>
      [...prev.filter((s) => s.id !== set.id), { ...set, saving: false }].sort(byTime),
    );
    if (res.error.code === "unauthorized") signedOut();
    else fail(`${res.error.message} The set is still there.`);
    return false;
  }

  async function undoAdd(id: string, reps: number) {
    const set = sets.find((s) => s.id === id) ?? { id, reps, createdAt: new Date().toISOString() };
    const ok = await deleteOnServer(set);
    if (ok) announce(`Removed ${reps}`, Math.max(0, total - reps));
  }

  async function saveEdit(value = editReps) {
    if (!editing) return;
    const { set, number } = editing;
    setEditing(null);
    if (value === set.reps) return;
    const before = total;
    setSets((prev) => prev.map((s) => (s.id === set.id ? { ...s, reps: value } : s)));
    maybeCelebrate(before, before - set.reps + value);
    const stored = await (inflight.current.get(set.id) ?? Promise.resolve(true));
    const { res, alreadyDone } = stored
      ? await retrying(() => editSetAction({ setId: set.id, reps: value }))
      : { res: null, alreadyDone: false };
    if (res && (res.ok || alreadyDone)) {
      announce(`Set ${number} changed to ${value}`, before - set.reps + value);
      toast.show(`Set ${number} updated to ${value}`);
      return;
    }
    setSets((prev) => prev.map((s) => (s.id === set.id ? { ...s, reps: set.reps } : s)));
    if (res && !res.ok && res.error.code === "unauthorized") signedOut();
    else
      fail(
        `${res && !res.ok ? res.error.message : "That set wasn't saved yet."} Set ${number} wasn't changed.`,
      );
  }

  async function confirmDelete() {
    if (!deleting) return;
    const { set, number } = deleting;
    setFocusAfterDelete("sets-heading");
    setDeleting(null);
    const ok = await deleteOnServer(set);
    if (!ok) return;
    announce(`Set ${number} deleted`, Math.max(0, total - set.reps));
    toast.show(`Set ${number} deleted`, {
      label: "Undo",
      onClick: () => void undoDelete(set, number),
    });
  }

  /** Brings back the exact set that was deleted (same id, time and day). */
  async function undoDelete(set: LoggedSet, number: number) {
    hidden.current.delete(set.id);
    setSets((prev) =>
      [...prev.filter((s) => s.id !== set.id), { ...set, saving: true }].sort(byTime),
    );
    const { res, alreadyDone } = await retrying(() => restoreSetAction({ setId: set.id }));
    if (res.ok || alreadyDone) {
      setSets((prev) => prev.map((s) => (s.id === set.id ? { ...s, saving: false } : s)));
      announce(`Set ${number} restored`, total + set.reps);
      return;
    }
    hidden.current.add(set.id);
    setSets((prev) => prev.filter((s) => s.id !== set.id));
    if (res.error.code === "unauthorized") signedOut();
    else fail(`${res.error.message} Set ${number} couldn't be restored.`);
  }

  return (
    <>
      {/* One announcement per change (toasts on this page stay quiet to avoid repeats). */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      {data.todayTruncated ? (
        <p className="mb-4 rounded-2xl bg-sun-tint px-4 py-3 text-sm">
          You logged over 1,000 sets today, so only the first 1,000 are shown here. Totals in
          History include all of them.
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:items-start md:gap-6">
        {/* Left: ring and logging */}
        <div className="flex flex-col gap-4 md:sticky md:top-6 md:gap-6">
          <div
            ref={ringRef}
            className={`rounded-[24px] transition-shadow duration-700 ${glow ? "shadow-glow-lime" : ""}`}
          >
            <HeroRing
              total={total}
              target={data.target}
              remaining={stats.remaining}
              over={stats.over}
              hit={stats.hit}
            />
          </div>
          <QuickAdd onAdd={(reps) => addSet(reps)} disabled={!online} />
        </div>

        {/* Right: streak, stats and today's sets */}
        <div className="flex flex-col gap-4 md:gap-6">
          <StreakWeek streak={stats.streak} week={stats.week} />
          <StatsGrid
            best={stats.best.total}
            avg7={stats.avg7}
            daysHit={stats.daysHit}
            lifetime={stats.lifetime}
          />
          <TodayTimeline
            sets={sets}
            timezone={data.timezone}
            onEdit={(set, number) => {
              setEditReps(set.reps);
              setEditing({ set, number });
            }}
            onDelete={(set, number) => {
              setFocusAfterDelete(undefined);
              setDeleting({ set, number });
            }}
          />
        </div>
      </div>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Edit set ${editing.number}` : "Edit set"}
        description="Change how many push-ups this set had."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={() => void saveEdit()} pill>
              Save
            </Button>
          </>
        }
      >
        <NumberStepper
          value={editReps}
          onChange={setEditReps}
          min={MIN_REPS}
          max={MAX_REPS}
          label="push-ups in this set"
          size="lg"
          onEnter={(n) => void saveEdit(n)}
          unit="push-ups"
        />
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        returnFocusTo={focusAfterDelete}
        title={deleting ? `Delete set ${deleting.number}?` : "Delete set?"}
        description={
          deleting
            ? `This removes ${deleting.set.reps} push-ups from today. You can undo right after.`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={() => void confirmDelete()} pill>
              Delete set
            </Button>
          </>
        }
      />
    </>
  );
}
