import type { LucideIcon } from "lucide-react";
import { Card } from "./card";

type Tone = "sun" | "violet" | "lime" | "pink" | "primary";

// Bright fills keep dark icons in both themes, so they stay visible in dark mode.
const iconTone: Record<Tone, string> = {
  sun: "bg-sun text-on-primary",
  violet: "bg-violet text-white",
  lime: "bg-lime text-on-primary",
  pink: "bg-pink text-on-primary",
  primary: "bg-primary text-on-primary",
};

export function StatTile({
  label,
  value,
  unit,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: LucideIcon;
  tone: Tone;
}) {
  return (
    <Card tone={tone} className="flex flex-col gap-4 p-5 shadow-none">
      <span
        className={`inline-flex size-10 items-center justify-center rounded-xl ${iconTone[tone]}`}
      >
        <Icon className="size-5" aria-hidden="true" strokeWidth={2.25} />
      </span>
      <div>
        <p className="text-3xl font-bold tracking-tight tabular">
          {value}
          {unit ? <span className="ml-1 text-base font-semibold text-muted">{unit}</span> : null}
        </p>
        <p className="mt-0.5 text-sm font-medium text-muted">{label}</p>
      </div>
    </Card>
  );
}
