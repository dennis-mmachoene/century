"use client";

import { Minus, Plus } from "lucide-react";
import { useId } from "react";

/** − [ number ] + control. Arrow keys work inside the input too. */
export function NumberStepper({
  value,
  onChange,
  min = 1,
  max = 500,
  step = 1,
  label,
  onEnter,
  size = "md",
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible label for the input. */
  label: string;
  onEnter?: () => void;
  size?: "md" | "lg";
}) {
  const id = useId();
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const h = size === "lg" ? "h-14" : "h-12";
  const btn = `inline-flex ${size === "lg" ? "size-14" : "size-12"} shrink-0 items-center justify-center rounded-2xl text-ink transition-transform duration-150 hover:bg-surface active:scale-90 disabled:opacity-40 motion-reduce:active:scale-100`;

  return (
    <div className={`flex ${h} items-center rounded-2xl bg-surface-2 p-0.5`}>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => {
          const n = e.currentTarget.valueAsNumber;
          if (Number.isFinite(n)) onChange(clamp(n));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
        className="w-full min-w-0 flex-1 appearance-none bg-transparent text-center text-lg font-bold tabular outline-none [-moz-appearance:textfield] focus-visible:rounded-lg focus-visible:outline-2 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        className={btn}
        onClick={() => onChange(clamp(value + step))}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
