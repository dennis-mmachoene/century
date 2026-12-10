"use client";

import { Check } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { limeForOver } from "@/lib/design/over-target";

export type HeatLevel = 0 | 1 | 2 | 3;

/** 0 = nothing, 1 = under half, 2 = half or more, 3 = target hit. */
export function heatLevel(total: number, target: number): HeatLevel {
  if (total <= 0) return 0;
  if (total >= target) return 3;
  return total >= target / 2 ? 2 : 1;
}

export const HEAT_CLASSES: Record<HeatLevel, string> = {
  0: "bg-surface-2 text-muted",
  1: "bg-[color-mix(in_oklab,var(--sun)_45%,var(--surface))] text-ink",
  2: "bg-[color-mix(in_oklab,var(--primary)_70%,var(--sun))] text-on-primary",
  3: "bg-lime text-on-primary",
};

export const HEAT_LABELS: Record<HeatLevel, string> = {
  0: "None",
  1: "Under half",
  2: "Half or more",
  3: "Target hit",
};

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WEEKDAYS_LONG = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 0 = Monday … 6 = Sunday, for the first day of the month. */
function mondayOffset(month: string): number {
  const d = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  return (d + 6) % 7;
}

const longDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export function formatLongDate(localDate: string): string {
  return longDate.format(new Date(`${localDate}T12:00:00Z`));
}

/**
 * Month calendar coloured by daily volume.
 * - Hover or focus a day for a tooltip; click or tap to select it.
 * - Arrow keys move between days (one tab stop for the whole month).
 */
export function Heatmap({
  month,
  totals,
  targetFor,
  todayLocalDate,
  selected,
  onSelect,
}: {
  /** YYYY-MM */
  month: string;
  /** localDate → total */
  totals: Map<string, number>;
  /** The target that applied on a given day. */
  targetFor: (localDate: string) => number;
  todayLocalDate: string;
  selected: string | null;
  onSelect: (localDate: string) => void;
}) {
  const count = daysInMonth(month);
  const offset = mondayOffset(month);
  const dates = useMemo(
    () => Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
    [month, count],
  );
  const lastSelectable = dates.filter((d) => d <= todayLocalDate).length - 1;
  const initialFocus = Math.max(
    0,
    selected && dates.includes(selected) ? dates.indexOf(selected) : lastSelectable,
  );
  const [focusIdx, setFocusIdx] = useState(initialFocus);
  const focusIndex = Math.min(focusIdx, Math.max(lastSelectable, 0));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function move(to: number) {
    const clamped = Math.max(0, Math.min(lastSelectable, to));
    setFocusIdx(clamped);
    refs.current[clamped]?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const map: Record<string, number> = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i - 7,
      ArrowDown: i + 7,
      Home: 0,
      End: lastSelectable,
    };
    const to = map[e.key];
    if (to === undefined) return;
    e.preventDefault();
    move(to);
  }

  return (
    <div>
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1.5" aria-hidden="true">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="pb-2 text-center text-xs font-semibold text-muted">
            {d}
          </span>
        ))}
      </div>
      <div
        role="group"
        aria-label="Days of the month"
        className="grid grid-cols-7 gap-0.5 sm:gap-1.5"
      >
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} aria-hidden="true" />
        ))}
        {dates.map((date, i) => {
          const future = date > todayLocalDate;
          const total = totals.get(date) ?? 0;
          const target = targetFor(date);
          const level = heatLevel(total, target);
          const isToday = date === todayLocalDate;
          const isSelected = date === selected;
          const weekday = WEEKDAYS_LONG[(offset + i) % 7];
          const label = future
            ? `${formatLongDate(date)}, upcoming`
            : `${formatLongDate(date)}: ${total} push-ups${level === 3 ? ", target hit" : ""}`;
          return (
            <div key={date} className="group relative">
              <button
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                disabled={future}
                tabIndex={i === focusIndex ? 0 : -1}
                aria-label={label}
                aria-pressed={isSelected}
                data-weekday={weekday}
                onClick={() => {
                  setFocusIdx(i);
                  onSelect(date);
                }}
                onKeyDown={(e) => onKey(e, i)}
                // Hit days deepen in green the further over target (capped so the number stays readable).
                style={
                  level === 3 && !future
                    ? { backgroundColor: limeForOver(total, target, 0.75) }
                    : undefined
                }
                className={`relative flex aspect-square w-full min-w-0 flex-col items-center justify-center rounded-xl text-sm font-semibold tabular transition-transform duration-150 hover:scale-[1.06] active:scale-95 disabled:pointer-events-none motion-reduce:hover:scale-100 sm:rounded-2xl ${
                  future ? "border-2 border-dashed border-line text-muted/60" : HEAT_CLASSES[level]
                } ${isSelected ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : ""} ${
                  isToday && !isSelected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                    : ""
                }`}
              >
                {i + 1}
                {level === 3 && !future ? (
                  <Check
                    className="absolute top-1 right-1 hidden size-3 sm:block"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
              {!future ? (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 rounded-xl bg-toast px-3 py-2 text-xs font-medium whitespace-nowrap text-on-toast shadow-pop sm:group-hover:block sm:group-has-[:focus-visible]:block"
                >
                  {formatLongDate(date)}
                  <span className="block font-bold tabular">
                    {total} push-ups{level === 3 ? " · target hit" : ""}
                  </span>
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HeatmapLegend() {
  return (
    <ul
      className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted"
      aria-label="Legend"
    >
      {([0, 1, 2, 3] as const).map((l) => (
        <li key={l} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-4 rounded-md ${HEAT_CLASSES[l]}`} />
          {HEAT_LABELS[l]}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="size-4 rounded-md"
          style={{ backgroundColor: limeForOver(2, 1, 0.75) }}
        />
        Way over
      </li>
    </ul>
  );
}
