"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";

const TARGET = 100;
const START = 35;
const spring = { type: "spring", stiffness: 300, damping: 20 } as const;

/** Client-only playground on the landing page. Nothing is saved. */
export function DemoCard() {
  const reduce = useReducedMotion();
  const [total, setTotal] = useState(START);
  const hit = total >= TARGET;

  return (
    <Card className="relative w-full max-w-sm p-6 shadow-pop">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Try it</p>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">
          Demo · nothing is saved
        </span>
      </div>

      <div className="mx-auto mt-4 flex max-w-[230px] justify-center">
        <ProgressRing value={total} target={TARGET} size={230} stroke={24} label="Demo progress">
          <AnimatedNumber value={total} className="text-6xl font-bold tracking-tight" />
          <span className="mt-1 text-sm font-medium text-muted">
            {hit ? (
              <span className="inline-flex items-center gap-1 font-semibold text-lime-strong">
                <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Target hit
              </span>
            ) : (
              `${TARGET - total} to go`
            )}
          </span>
        </ProgressRing>
      </div>
      <p className="sr-only" aria-live="polite">
        Demo: {total} of {TARGET}
      </p>

      <div className="mt-5 grid grid-cols-[1fr_1fr_auto] gap-2">
        {[5, 10].map((n) => (
          <motion.button
            key={n}
            type="button"
            whileTap={reduce ? undefined : { scale: 0.95 }}
            transition={spring}
            onClick={() => setTotal((t) => t + n)}
            className="h-12 rounded-full bg-primary text-lg font-bold text-on-primary tabular shadow-[0_8px_20px_-8px_var(--primary)]"
          >
            +{n}
          </motion.button>
        ))}
        <motion.button
          type="button"
          whileTap={reduce ? undefined : { scale: 0.92 }}
          transition={spring}
          onClick={() => setTotal(START)}
          aria-label="Reset demo"
          className="inline-flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted hover:text-ink"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
        </motion.button>
      </div>
    </Card>
  );
}
