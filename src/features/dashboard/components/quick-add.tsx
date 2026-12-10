"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { Plus } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { MAX_REPS, MIN_REPS } from "@/features/sets/schemas";
import { NumberStepper } from "@/components/ui/number-stepper";

export const QUICK_AMOUNTS = [5, 10, 15, 20] as const;

const spring = { type: "spring", stiffness: 300, damping: 20 } as const;

/** A soft ring that expands from a button after it logs a set. */
function Pulse({ pulseKey }: { pulseKey: number }) {
  return (
    <AnimatePresence>
      <motion.span
        key={pulseKey}
        aria-hidden="true"
        initial={{ opacity: 0.55, scale: 1 }}
        animate={{ opacity: 0, scale: 1.35 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0 rounded-full border-2 border-primary"
      />
    </AnimatePresence>
  );
}

/**
 * Quick-add pills (+5 … +20) and a custom amount with an "Add set" button.
 * On phones it sits fixed at the bottom of the screen, within thumb reach.
 */
const CUSTOM_KEY = "century:custom-reps";

const DEFAULT_CUSTOM = 12;
const noop = () => () => {};

function readCustom(): number {
  try {
    const n = Number(window.localStorage.getItem(CUSTOM_KEY));
    return Number.isInteger(n) && n >= MIN_REPS && n <= MAX_REPS ? n : DEFAULT_CUSTOM;
  } catch {
    return DEFAULT_CUSTOM;
  }
}

export function QuickAdd({
  onAdd,
  disabled = false,
}: {
  onAdd: (reps: number) => void;
  /** Offline: logging is paused (a banner explains why). */
  disabled?: boolean;
}) {
  const reduce = useReducedMotion();
  // Remembers your last custom amount on this device (12 until the page has loaded).
  const stored = useSyncExternalStore(noop, readCustom, () => DEFAULT_CUSTOM);
  const [chosen, setChosen] = useState<number | null>(null);
  const custom = chosen ?? stored;
  const [customValid, setCustomValid] = useState(true);
  const [pulse, setPulse] = useState<{ key: string; n: number } | null>(null);

  function setCustom(n: number) {
    setChosen(n);
    try {
      window.localStorage.setItem(CUSTOM_KEY, String(n));
    } catch {
      // Storage unavailable (private mode): it just won't be remembered.
    }
  }

  function log(reps: number, key: string) {
    if (disabled) return;
    onAdd(reps);
    setPulse((p) => ({ key, n: (p?.n ?? 0) + 1 }));
  }

  return (
    <section
      aria-labelledby="log-heading"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-pop backdrop-blur-xl md:static md:rounded-[24px] md:border md:bg-surface md:p-5 md:shadow-card md:backdrop-blur-none"
    >
      <h2 id="log-heading" className="mb-3 hidden text-base font-semibold tracking-tight md:block">
        Log a set
      </h2>
      <h2 className="sr-only md:hidden">Log a set</h2>

      <div className="grid grid-cols-4 gap-2">
        {QUICK_AMOUNTS.map((n) => {
          const key = `q${n}`;
          return (
            <motion.button
              key={n}
              type="button"
              onClick={() => log(n, key)}
              disabled={disabled}
              whileTap={reduce ? undefined : { scale: 0.95 }}
              transition={spring}
              aria-label={`Log ${n} push-ups`}
              className="relative h-14 rounded-full bg-primary-tint text-lg font-bold text-ink tabular transition-colors hover:bg-primary hover:text-on-primary disabled:pointer-events-none disabled:opacity-50"
            >
              +{n}
              {pulse?.key === key && !reduce ? <Pulse pulseKey={pulse.n} /> : null}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-2 flex gap-2">
        <div className="flex-1">
          <NumberStepper
            value={custom}
            onChange={setCustom}
            min={MIN_REPS}
            max={MAX_REPS}
            label="custom set size"
            unit="push-ups"
            onValidChange={setCustomValid}
            onEnter={(n) => log(n, "custom")}
          />
        </div>
        <motion.button
          type="button"
          onClick={() => log(custom, "custom")}
          disabled={disabled || !customValid}
          whileTap={reduce ? undefined : { scale: 0.95 }}
          transition={spring}
          className="relative inline-flex h-12 shrink-0 items-center gap-1.5 self-start rounded-full bg-primary px-5 font-semibold text-on-primary shadow-[0_8px_20px_-8px_var(--primary)] disabled:pointer-events-none disabled:opacity-50"
        >
          <Plus className="size-4" strokeWidth={3} aria-hidden="true" />
          Add set
          {pulse?.key === "custom" && !reduce ? <Pulse pulseKey={pulse.n} /> : null}
        </motion.button>
      </div>
    </section>
  );
}
