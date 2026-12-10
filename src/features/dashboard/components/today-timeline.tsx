"use client";

import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import type { ComponentProps, ReactNode } from "react";
import { Dumbbell } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TimelineItem, type DotTone } from "@/components/ui/timeline-item";
import { formatTime } from "../derive";
import type { LoggedSet } from "../types";

const TONES: DotTone[] = ["primary", "sun", "violet", "pink"];

export function TodayTimeline({
  sets,
  timezone,
  onEdit,
  onDelete,
}: {
  sets: LoggedSet[];
  timezone: string;
  onEdit: (set: LoggedSet, setNumber: number) => void;
  onDelete: (set: LoggedSet, setNumber: number) => void;
}) {
  const reduce = useReducedMotion();
  // Newest first; set numbers still count from the first set of the day.
  const rows = sets.map((s, i) => ({ set: s, number: i + 1 })).reverse();

  return (
    <Card as="section" aria-labelledby="sets-heading" className="p-5">
      <div className="flex items-center justify-between">
        <h2
          id="sets-heading"
          tabIndex={-1}
          className="text-base font-semibold tracking-tight outline-none"
        >
          Today&apos;s sets
        </h2>
        <span className="text-sm text-muted tabular">
          {sets.length} {sets.length === 1 ? "set" : "sets"}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl bg-surface-2 px-6 py-8 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary-tint">
            <Dumbbell className="size-6 text-primary-strong" aria-hidden="true" />
          </span>
          <p className="font-semibold">No sets yet.</p>
          <p className="-mt-2 text-sm text-muted">Each set you log shows up here.</p>
        </div>
      ) : (
        <ul className="mt-3">
          <AnimatePresence initial={false}>
            {rows.map(({ set, number }, i) => (
              <Row
                key={set.id}
                layout={!reduce}
                initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -8 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, height: "auto", y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, x: 24 }}
                transition={{ type: "spring", stiffness: 300, damping: 26 }}
                className="overflow-hidden"
              >
                <TimelineItem
                  setNumber={number}
                  reps={set.reps}
                  time={formatTime(set.createdAt, timezone)}
                  tone={TONES[(number - 1) % TONES.length] ?? "primary"}
                  isLast={i === rows.length - 1}
                  saving={Boolean(set.saving)}
                  onEdit={() => onEdit(set, number)}
                  onDelete={() => onDelete(set, number)}
                />
              </Row>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}

/** A timeline row that becomes inert while it animates out (no stray clicks or duplicate names). */
function Row({ children, ...props }: ComponentProps<typeof motion.li> & { children: ReactNode }) {
  const present = useIsPresent();
  return (
    <motion.li {...props} inert={!present} aria-hidden={!present || undefined}>
      {children}
    </motion.li>
  );
}
