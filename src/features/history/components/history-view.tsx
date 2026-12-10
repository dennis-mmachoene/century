"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Target } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { buttonClasses, IconButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatLongDate, Heatmap, HeatmapLegend, heatLevel } from "@/components/ui/heatmap";
import { limeForOver } from "@/lib/design/over-target";
import { addDays } from "@/lib/time/local-date";
import type { DaySummary, HistoryData } from "../types";

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const shortDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

export function HistoryView({ data }: { data: HistoryData }) {
  if (data.days.length === 0) return <HistoryEmpty />;
  return <HistoryContent data={data} />;
}

function HistoryContent({ data }: { data: HistoryData }) {
  const reduce = useReducedMotion();
  const currentMonth = data.todayLocalDate.slice(0, 7);
  const firstMonth = data.days[0]?.localDate.slice(0, 7) ?? currentMonth;
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string>(data.todayLocalDate);
  const totals = useMemo(() => new Map(data.days.map((d) => [d.localDate, d.total])), [data.days]);
  const targets = useMemo(
    () => new Map(data.days.map((d) => [d.localDate, d.target])),
    [data.days],
  );
  const targetFor = (localDate: string) => targets.get(localDate) ?? data.currentTarget;

  const monthDays = data.days.filter((d) => d.localDate.startsWith(month));
  const monthTotal = monthDays.reduce((s, d) => s + d.total, 0);
  const monthHit = monthDays.filter((d) => d.total >= d.target).length;
  const selectedTotal = totals.get(selected) ?? 0;
  const selectedTarget = targetFor(selected);

  const recent: DaySummary[] = Array.from({ length: 14 }, (_, i) => {
    const localDate = addDays(data.todayLocalDate, -i);
    return { localDate, total: totals.get(localDate) ?? 0, target: targetFor(localDate) };
  });

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-start md:gap-6">
      <Card as="section" aria-labelledby="month-heading" className="p-3 sm:p-6">
        <div className="flex items-center justify-between gap-2 px-1 pt-1 sm:px-0 sm:pt-0">
          <div>
            <h2 id="month-heading" className="text-xl font-bold tracking-tight" aria-live="polite">
              {monthName.format(new Date(`${month}-01T12:00:00Z`))}
            </h2>
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink tabular">
                {monthTotal.toLocaleString("en-US")}
              </span>{" "}
              push-ups · <span className="font-semibold text-ink tabular">{monthHit}</span> days hit
            </p>
          </div>
          <div className="flex gap-1">
            <IconButton
              aria-label="Previous month"
              onClick={() => setMonth((m) => shiftMonth(m, -1))}
              disabled={month <= firstMonth}
              className="disabled:opacity-30"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </IconButton>
            <IconButton
              aria-label="Next month"
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              disabled={month >= currentMonth}
              className="disabled:opacity-30"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        <div className="mt-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={month}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: 12 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
            >
              <Heatmap
                month={month}
                totals={totals}
                targetFor={targetFor}
                todayLocalDate={data.todayLocalDate}
                selected={selected}
                onSelect={setSelected}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {monthTotal === 0 ? (
          <p className="mt-4 rounded-2xl bg-surface-2 px-4 py-3 text-center text-sm text-muted">
            Nothing logged this month.
          </p>
        ) : null}

        <div className="mt-5 px-1 sm:px-0">
          <HeatmapLegend />
        </div>

        {/* Selected day details (works for tap on phones, where there's no hover). */}
        <div
          className="mt-5 flex items-center gap-4 rounded-2xl bg-surface-2 p-4"
          aria-live="polite"
        >
          <span
            className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl ${
              selectedTotal >= selectedTarget
                ? "bg-lime text-on-primary"
                : "bg-primary-tint text-primary-strong"
            }`}
          >
            {selectedTotal >= selectedTarget ? (
              <Check className="size-6" strokeWidth={3} aria-hidden="true" />
            ) : (
              <CalendarDays className="size-6" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-semibold">
              {selected === data.todayLocalDate ? "Today" : formatLongDate(selected)}
            </p>
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink tabular">{selectedTotal}</span> of{" "}
              {selectedTarget} push-ups
              {selectedTotal >= selectedTarget ? " · target hit" : ""}
            </p>
          </div>
        </div>
      </Card>

      <Card as="section" aria-labelledby="recent-heading" className="p-5 sm:p-6">
        <h2 id="recent-heading" className="text-base font-semibold tracking-tight">
          Last 14 days
        </h2>
        <ul className="mt-4 flex flex-col gap-1">
          {recent.map((d, i) => {
            const level = heatLevel(d.total, d.target);
            const pct = Math.min(d.total / d.target, 1) * 100;
            const label =
              i === 0
                ? "Today"
                : i === 1
                  ? "Yesterday"
                  : shortDate.format(new Date(`${d.localDate}T12:00:00Z`));
            return (
              <li key={d.localDate}>
                <button
                  type="button"
                  onClick={() => {
                    setMonth(d.localDate.slice(0, 7));
                    setSelected(d.localDate);
                  }}
                  className="grid w-full grid-cols-[6.5rem_1fr_3.25rem] items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-surface-2"
                >
                  <span className={`text-sm font-medium ${i === 0 ? "text-primary-strong" : ""}`}>
                    {label}
                  </span>
                  <span
                    className="h-2.5 overflow-hidden rounded-full bg-surface-2"
                    aria-hidden="true"
                  >
                    <span
                      className={`block h-full rounded-full ${
                        level === 3 ? "" : "bg-gradient-to-r from-primary to-sun"
                      }`}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: level === 3 ? limeForOver(d.total, d.target) : undefined,
                      }}
                    />
                  </span>
                  <span className="flex items-center justify-end gap-1 text-sm font-bold tabular">
                    {d.total}
                    <span className="sr-only">
                      {" "}
                      push-ups{level === 3 ? ", target hit" : ""}. Show on calendar
                    </span>
                    {level === 3 ? (
                      <Check
                        className="size-3.5 text-lime-strong"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function HistoryEmpty() {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <span className="inline-flex size-16 items-center justify-center rounded-3xl bg-sun-tint">
        <Target className="size-8 text-sun-strong" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-xl font-bold tracking-tight">Your calendar is waiting</h2>
      <p className="mt-2 max-w-sm text-muted">
        Log your first set and this page starts filling with colour, one day at a time.
      </p>
      <Link href="/dashboard" className={buttonClasses({ pill: true, className: "mt-6" })}>
        Log a set
      </Link>
    </Card>
  );
}
