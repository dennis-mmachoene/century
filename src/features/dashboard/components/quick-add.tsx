"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { Plus } from "lucide-react";
import { useState } from "react";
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
export function QuickAdd({ onAdd }: { onAdd: (reps: number) => void }) {
  const reduce = useReducedMotion();
  const [custom, setCustom] = useState(12);
  const [pulse, setPulse] = useState<{ key: string; n: number } | null>(null);

  function log(reps: number, key: string) {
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
              whileTap={reduce ? undefined : { scale: 0.95 }}
              transition={spring}
              aria-label={`Log ${n} push-ups`}
              className="relative h-14 rounded-full bg-primary-tint text-lg font-bold text-ink tabular transition-colors hover:bg-primary hover:text-on-primary"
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
            min={1}
            max={500}
            label="custom set size"
            onEnter={() => log(custom, "custom")}
          />
        </div>
        <motion.button
          type="button"
          onClick={() => log(custom, "custom")}
          whileTap={reduce ? undefined : { scale: 0.95 }}
          transition={spring}
          className="relative inline-flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 font-semibold text-on-primary shadow-[0_8px_20px_-8px_var(--primary)]"
        >
          <Plus className="size-4" strokeWidth={3} aria-hidden="true" />
          Add set
          {pulse?.key === "custom" && !reduce ? <Pulse pulseKey={pulse.n} /> : null}
        </motion.button>
      </div>
    </section>
  );
}
