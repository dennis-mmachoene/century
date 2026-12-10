import { Activity, Target, TrendingUp, Trophy } from "lucide-react";
import { StatTile } from "@/components/ui/stat-tile";

const n = (v: number) => v.toLocaleString("en-US");

export function StatsGrid({
  best,
  avg7,
  daysHit,
  lifetime,
}: {
  best: number;
  avg7: number;
  daysHit: number;
  lifetime: number;
}) {
  return (
    <section aria-labelledby="stats-heading">
      <h2 id="stats-heading" className="sr-only">
        Your stats
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <StatTile tone="sun" icon={Trophy} label="Best day" value={n(best)} />
        <StatTile tone="violet" icon={TrendingUp} label="7-day average" value={n(avg7)} />
        <StatTile tone="lime" icon={Target} label="Days hit target" value={n(daysHit)} />
        <StatTile tone="pink" icon={Activity} label="Lifetime push-ups" value={n(lifetime)} />
      </div>
    </section>
  );
}
