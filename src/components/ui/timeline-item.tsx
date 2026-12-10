import { Pencil, Trash2 } from "lucide-react";

export type DotTone = "primary" | "sun" | "violet" | "pink" | "lime";

const dot: Record<DotTone, string> = {
  primary: "bg-primary",
  sun: "bg-sun",
  violet: "bg-violet",
  pink: "bg-pink",
  lime: "bg-lime",
};

/**
 * One row in a vertical timeline: coloured dot, "Set 4 · +10 · 2:14 PM",
 * and edit/delete actions (always visible on touch, revealed on hover/focus on desktop).
 */
export function TimelineItem({
  setNumber,
  reps,
  time,
  tone,
  isLast,
  saving = false,
  onEdit,
  onDelete,
}: {
  setNumber: number;
  reps: number;
  time: string;
  tone: DotTone;
  isLast: boolean;
  /** Not confirmed by the server yet: shown faintly with "Saving…". */
  saving?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div
      className={`group relative flex items-center gap-3 py-1.5 transition-opacity sm:gap-4 ${
        saving ? "opacity-60" : ""
      }`}
    >
      {/* Connector line */}
      {!isLast ? (
        <span
          aria-hidden="true"
          className="absolute top-8 bottom-[-14px] left-[11px] w-0.5 bg-line"
        />
      ) : null}
      <span
        aria-hidden="true"
        className={`relative z-10 size-6 shrink-0 rounded-full border-4 border-surface ${dot[tone]} shadow-[0_0_0_1px_var(--line)]`}
      />
      <p className="flex min-w-0 flex-1 items-baseline gap-x-1.5 text-sm whitespace-nowrap sm:gap-x-2 sm:text-[15px]">
        <span className="font-semibold">Set {setNumber}</span>
        <span className="text-muted" aria-hidden="true">
          ·
        </span>
        <span className="font-semibold text-primary-strong tabular">+{reps}</span>
        <span className="text-muted" aria-hidden="true">
          ·
        </span>
        {saving ? (
          <span className="text-muted italic">Saving…</span>
        ) : (
          <time className="text-muted tabular">{time}</time>
        )}
      </p>
      {onEdit || onDelete ? (
        <div className="flex gap-0.5 transition-opacity duration-200 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          {onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit set ${setNumber}`}
              className="inline-flex size-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink"
            >
              <Pencil className="size-4" aria-hidden="true" />
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete set ${setNumber}`}
              className="inline-flex size-11 items-center justify-center rounded-xl text-muted hover:bg-danger-tint hover:text-danger-strong"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
