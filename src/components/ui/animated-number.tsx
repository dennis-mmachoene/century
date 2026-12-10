"use client";

import { motion, useSpring, useTransform } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { useEffect } from "react";

/**
 * A number that counts up (or down) to `value` with a spring.
 * Screen readers get the final value only, via the parent's live region.
 */
export function AnimatedNumber({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const spring = useSpring(value, { stiffness: 120, damping: 20, mass: 0.8 });
  const rounded = useTransform(spring, (v) => Math.round(v).toLocaleString("en-US"));

  useEffect(() => {
    if (reduce) spring.jump(value);
    else spring.set(value);
  }, [value, reduce, spring]);

  return (
    <motion.span className={`tabular ${className}`} aria-hidden="true">
      {rounded}
    </motion.span>
  );
}
