"use client";

import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
import type { SetRecord } from "@/lib/repositories/sets.repository";
import { alreadyCelebrated, fireConfetti, markCelebrated } from "../celebrate";
import { deriveStats } from "../derive";
import type { DashboardData, LoggedSet } from "../types";
import { HeroRing } from "./hero-ring";
import { QuickAdd } from "./quick-add";
import { StatsGrid } from "./stats-grid";
import { StreakWeek } from "./streak-week";
import { TodayTimeline } from "./today-timeline";

/**
 * Interactive dashboard.
 *
 * Every change shows on screen instantly (optimistic update), then is saved
 * with a Server Action. If saving fails, the change is rolled back and an
 * error toast explains it. Ids that start with "temp-" are sets still saving.
 */
export function DashboardView({ data }: { data: DashboardData }) {
  return (
    <ToastProvider bottomOffsetClass="bottom-[calc(10rem+env(safe-area-inset-bottom))] md:bottom-6">
      <TimezoneSync confirmed={data.timezoneConfirmed} current={data.timezone} />
      <DashboardInner data={data} />
    </ToastProvider>
  );
}

let tempCounter = 0;
const newTempId = () => `temp-${Date.now()}-${tempCounter++}`;
const byTime = (a: LoggedSet, b: LoggedSet) => a.createdAt.localeCompare(b.createdAt);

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
    void saveDetectedTimezoneAction({ timezone: detected }).then((res) => {
      if (res.ok && res.data.changed && detected !== current) router.refresh();
    });
  }, [confirmed, current, router]);
  return null;
}

function DashboardInner({ data }: { data: DashboardData }) {
  const toast = useToast();
  const reduce = useReducedMotion();
  const [sets, setSets] = useState<LoggedSet[]>(data.todaySets);
  const [editing, setEditing] = useState<{ set: LoggedSet; number: number } | null>(null);
  const [editReps, setEditReps] = useState(10);
  const [deleting, setDeleting] = useState<{ set: LoggedSet; number: number } | null>(null);
  const [glow, setGlow] = useState(false);
  const celebratedRef = useRef(false);
  const ringRef = useRef<HTMLDivElement>(null);
  /** temp id → promise of the real id (null if saving failed). */
  const pending = useRef(new Map<string, Promise<string | null>>());
  /** temp id → real id, once known. */
  const realIds = useRef(new Map<string, string>());

  const total = useMemo(() => sets.reduce((s, x) => s + x.reps, 0), [sets]);
  const stats = useMemo(() => deriveStats(data, total), [data, total]);

  const fail = (message: string) => toast.show(message, undefined, "error");

  /** The saved id for a set, waiting for it if it's still being created. */
  async function resolveId(id: string): Promise<string | null> {
    return (
      realIds.current.get(id) ??
      (await pending.current.get(id)) ??
      (id.startsWith("temp-") ? null : id)
    );
  }

  const removeLocal = (id: string) =>
    setSets((prev) => prev.filter((s) => s.id !== id && s.id !== realIds.current.get(id)));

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

  /** Optimistically adds a set, saves it, and swaps in the real id. */
  function createSet(
    reps: number,
    save: () => Promise<ActionResult<SetRecord>>,
    createdAt = new Date().toISOString(),
  ): string {
    const id = newTempId();
    setSets((prev) => [...prev, { id, clientKey: id, reps, createdAt }].sort(byTime));
    const promise = save()
      .then((res) => {
        if (!res.ok) throw new Error(res.error.message);
        realIds.current.set(id, res.data.id);
        setSets((prev) =>
          prev.map((s) =>
            s.id === id
              ? {
                  id: res.data.id,
                  clientKey: id,
                  reps: res.data.reps,
                  createdAt: res.data.createdAt,
                }
              : s,
          ),
        );
        return res.data.id;
      })
      .catch((err: unknown) => {
        setSets((prev) => prev.filter((s) => s.id !== id));
        fail(err instanceof Error && err.message ? err.message : "Couldn't save that set.");
        return null;
      })
      .finally(() => pending.current.delete(id));
    pending.current.set(id, promise);
    return id;
  }

  /** Deletes a set on the server; puts it back on screen if that fails. */
  async function removeSet(set: LoggedSet): Promise<boolean> {
    removeLocal(set.id);
    const realId = await resolveId(set.id);
    if (!realId) return true; // it never saved, so there's nothing to delete
    const res = await deleteSetAction({ setId: realId });
    if (!res.ok && res.error.code !== "not_found") {
      setSets((prev) => [...prev, { ...set, id: realId }].sort(byTime));
      fail(res.error.message);
      return false;
    }
    return true;
  }

  function addSet(reps: number) {
    const before = total;
    const tempId = createSet(reps, () => logSetAction({ reps }));
    maybeCelebrate(before, before + reps);
    toast.show(`+${reps} logged`, {
      label: "Undo",
      onClick: () => void removeSet({ id: tempId, reps, createdAt: "" }),
    });
  }

  async function saveEdit() {
    if (!editing) return;
    const { set, number } = editing;
    const reps = editReps;
    setEditing(null);
    if (reps === set.reps) return;
    const before = total;
    const isThis = (s: LoggedSet) => s.id === set.id || s.id === realIds.current.get(set.id);
    setSets((prev) => prev.map((s) => (isThis(s) ? { ...s, reps } : s)));
    maybeCelebrate(before, before - set.reps + reps);
    const realId = await resolveId(set.id);
    const res = realId ? await editSetAction({ setId: realId, reps }) : null;
    if (!res?.ok) {
      setSets((prev) => prev.map((s) => (isThis(s) ? { ...s, reps: set.reps } : s)));
      fail(res && !res.ok ? res.error.message : "Couldn't update that set.");
      return;
    }
    toast.show(`Set ${number} updated to ${reps}`);
  }

  async function confirmDelete() {
    if (!deleting) return;
    const { set, number } = deleting;
    setDeleting(null);
    const done = await removeSet(set);
    if (!done) return;
    toast.show(`Set ${number} deleted`, {
      label: "Undo",
      onClick: () => {
        createSet(
          set.reps,
          () => restoreSetAction({ reps: set.reps, createdAt: set.createdAt }),
          set.createdAt,
        );
      },
    });
  }

  return (
    <>
      {/* Screen readers hear progress after every change. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {total} of {data.target} push-ups
      </p>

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
          <QuickAdd onAdd={addSet} />
        </div>

        {/* Right: streak, stats and today's sets */}
        <div className="flex flex-col gap-4 md:gap-6">
          <StreakWeek streak={stats.streak} week={stats.week} target={data.target} />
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
            onDelete={(set, number) => setDeleting({ set, number })}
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
          label="push-ups in this set"
          size="lg"
          onEnter={() => void saveEdit()}
        />
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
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
