import { Check, Flame } from "lucide-react";
import { Card } from "@/components/ui/card";
import { MiniRing } from "@/components/ui/progress-ring";
import type { WeekDay } from "../derive";

/** Current streak chip and the last 7 days as small rings. */
export function StreakWeek({
  streak,
  week,
  target,
}: {
  streak: number;
  week: WeekDay[];
  target: number;
}) {
  return (
    <Card as="section" aria-labelledby="week-heading" className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="week-heading" className="text-base font-semibold tracking-tight">
          This week
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-tint px-3 py-1.5 text-sm font-bold text-ink">
          <Flame className="size-4 fill-sun text-sun-strong" aria-hidden="true" />
          <span className="tabular">{streak}</span>
          <span className="font-semibold text-muted">day streak</span>
        </span>
      </div>

      <ol className="mt-4 grid grid-cols-7 gap-1">
        {week.map((d) => {
          const hit = d.total >= target;
          const status = d.isFuture
            ? "upcoming"
            : hit
              ? `${d.total} push-ups, target hit`
              : d.total > 0
                ? `${d.total} push-ups`
                : "no sets";
          return (
            <li key={d.localDate} className="flex flex-col items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                  d.isToday
                    ? "bg-primary text-on-primary"
                    : d.isFuture
                      ? "text-muted/60"
                      : "text-muted"
                }`}
              >
                {d.label}
              </span>
              <span className="relative inline-flex">
                <MiniRing value={d.total} target={target} size={40} stroke={7} dim={d.isFuture} />
                {hit && !d.isFuture ? (
                  <Check
                    className="absolute inset-0 m-auto size-3.5 text-lime-strong"
                    strokeWidth={3.5}
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <span className="sr-only">
                {d.isToday ? "Today" : d.longLabel}: {status}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
