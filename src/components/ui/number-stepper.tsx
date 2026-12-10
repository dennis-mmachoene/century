"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";

/**
 * − [ number ] + control.
 *
 * The field keeps what you type as text, so you can clear it and retype.
 * The number is checked when you leave the field or press Enter: values
 * outside min–max (or with decimals) show a short message instead of being
 * silently changed. Arrow keys still step the value.
 */
export function NumberStepper({
  value,
  onChange,
  min = 1,
  max = 500,
  step = 1,
  label,
  onEnter,
  size = "md",
  unit = "",
  onValidChange,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible label for the input. */
  label: string;
  /** Called with a valid value when Enter is pressed. */
  onEnter?: (n: number) => void;
  size?: "md" | "lg";
  /** Optional unit for the error message, e.g. "push-ups". */
  unit?: string;
  /** Told whether the typed text is currently a valid value (e.g. to disable a submit button). */
  onValidChange?: (valid: boolean) => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState<string | null>(null);

  // Keep the text in sync when the value changes from outside (buttons, presets).
  // Adjusting state during render is React's recommended pattern for this.
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (Number(draft) !== value) setDraft(String(value));
  }

  const h = size === "lg" ? "h-14" : "h-12";
  const btn = `inline-flex ${size === "lg" ? "size-14" : "size-12"} shrink-0 items-center justify-center rounded-2xl text-ink transition-transform duration-150 hover:bg-surface active:scale-90 disabled:opacity-40 motion-reduce:active:scale-100`;
  const range = `${min}–${max}${unit ? ` ${unit}` : ""}`;

  /** Parses text without showing anything. */
  function parse(text: string): number | null {
    const t = text.trim();
    if (t === "") return null;
    const n = Number(t);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  }

  /** Validates the typed text and shows a message if it's wrong. Returns the number if valid. */
  function commit(): number | null {
    const text = draft.trim();
    if (text === "") {
      setError(`Enter a number from ${range}.`);
      return null;
    }
    const n = Number(text);
    if (!Number.isFinite(n) || !Number.isInteger(n)) {
      setError("Use a whole number.");
      return null;
    }
    if (n < min || n > max) {
      setError(`Choose a number from ${range}.`);
      return null;
    }
    setError(null);
    if (n !== value) onChange(n);
    return n;
  }

  function stepBy(delta: number) {
    const base = Number.isFinite(Number(draft)) && draft.trim() !== "" ? Number(draft) : value;
    const next = Math.min(max, Math.max(min, Math.round(base + delta)));
    setError(null);
    setDraft(String(next));
    onValidChange?.(true);
    onChange(next);
  }

  return (
    <div>
      <div
        className={`flex ${h} items-center rounded-2xl bg-surface-2 p-0.5 ${
          error ? "ring-2 ring-danger" : ""
        }`}
      >
        <button
          type="button"
          className={btn}
          onClick={() => stepBy(-step)}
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
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={draft}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            const text = e.target.value.replace(/[^\d.-]/g, "");
            setDraft(text);
            if (error) setError(null);
            // Valid values apply as you type, so a button next to the field
            // always uses what's on screen.
            const n = parse(text);
            onValidChange?.(n !== null);
            if (n !== null && n !== value) onChange(n);
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              stepBy(step);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              stepBy(-step);
            } else if (e.key === "Enter") {
              e.preventDefault();
              const n = commit();
              if (n !== null && onEnter) onEnter(n);
            }
          }}
          className="w-full min-w-0 flex-1 bg-transparent text-center text-lg font-bold tabular outline-none focus-visible:rounded-lg focus-visible:outline-2"
        />
        <button
          type="button"
          className={btn}
          onClick={() => stepBy(step)}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger-strong">
          {error}
        </p>
      ) : null}
    </div>
  );
}
