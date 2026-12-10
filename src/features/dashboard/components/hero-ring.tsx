"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { Check, Sparkles } from "lucide-react";
import { Blob } from "@/components/decor";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";

/** The hero card: big ring, huge count, and what's left (or the bonus). */
export function HeroRing({
  total,
  target,
  remaining,
  over,
  hit,
}: {
  total: number;
  target: number;
  remaining: number;
  over: number;
  hit: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <Card
      as="section"
      aria-labelledby="today-heading"
      className="relative overflow-hidden px-5 pt-6 pb-8"
    >
      <h2 id="today-heading" className="sr-only">
        Today&apos;s progress
      </h2>
      <Blob tone={hit ? "lime" : "sun"} className="-top-24 -right-16 size-80" strength={40} />
      <Blob tone={hit ? "lime" : "primary"} className="-bottom-28 -left-20 size-80" strength={22} />

      <div className="relative mx-auto flex w-full max-w-[340px] justify-center">
        <ProgressRing value={total} target={target} size={340} stroke={32} label="Today's progress">
          <AnimatePresence>
            {hit ? (
              <motion.span
                key="badge"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.8 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="mb-2 inline-flex items-center gap-1 overflow-hidden rounded-full bg-lime bg-[linear-gradient(110deg,transparent_30%,rgb(255_255_255/0.55)_50%,transparent_70%)] bg-[length:200%_100%] px-3 py-1 text-xs font-bold tracking-wide text-ink uppercase motion-safe:animate-shimmer"
              >
                <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                Target hit
              </motion.span>
            ) : null}
          </AnimatePresence>

          <AnimatedNumber value={total} className="text-display" />
          <span className="mt-1 text-base font-medium text-muted">of {target}</span>

          <div className="mt-3 h-8">
            {hit ? (
              over > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-tint px-3 py-1 text-sm font-semibold text-lime-strong">
                  <Sparkles className="size-4" aria-hidden="true" />+{over} over target
                </span>
              ) : (
                <span className="text-sm font-semibold text-lime-strong">Century complete</span>
              )
            ) : (
              <span className="text-lg font-semibold">
                <span className="text-primary-strong tabular">{remaining}</span> to go
              </span>
            )}
          </div>
        </ProgressRing>
      </div>
    </Card>
  );
}
