"use client";

import { motion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { useEffect, type ReactNode } from "react";
import { limeForOver, overDepth, ringThickness } from "@/lib/design/over-target";

interface ProgressRingProps {
  value: number;
  target: number;
  /** Diameter in px of the drawing; the ring scales down with its container. */
  size?: number;
  /** Base ring thickness in px (at `size`). */
  stroke?: number;
  /** Content shown in the middle (the big number, labels...). */
  children?: ReactNode;
  className?: string;
  /** Accessible name, e.g. "Today's progress". */
  label: string;
}

/** Fraction of the current lap: 0.4 → 0.4, 1 → 1, 1.25 → 0.25, 2 → 1. */
export function lapFraction(progress: number): number {
  if (progress <= 1) return Math.max(progress, 0);
  const f = progress % 1;
  return f === 0 ? 1 : f;
}

/**
 * Activity ring.
 *
 * Built from layered, masked circles rather than an SVG stroke, so the arc can
 * use a true sweep (conic) gradient:
 * - A small arrow marks the start at 12 o'clock.
 * - Past the target the ring keeps going round: a new lap overlaps the full
 *   ring, and the end cap casts a soft shadow so you can see the overlap.
 * - Orange → yellow while in progress. Once hit it turns green, deepening and
 *   thickening (inwards) the further past the target you go.
 */
export function ProgressRing({
  value,
  target,
  size = 320,
  stroke = 22,
  children,
  className = "",
  label,
}: ProgressRingProps) {
  const reduce = useReducedMotion();
  const ratio = target > 0 ? Math.max(value / target, 0) : 0;
  const hit = target > 0 && value >= target;
  const thick = ringThickness(stroke, value, target);

  const start = hit ? limeForOver(value, target) : "var(--primary)";
  const end = hit ? `color-mix(in oklab, ${start} 55%, var(--lime))` : "var(--sun)";

  const progress = useSpring(ratio, { stiffness: 90, damping: 18, mass: 1 });
  const width = useSpring(thick, { stiffness: 300, damping: 20 });
  useEffect(() => {
    if (reduce) progress.jump(ratio);
    else progress.set(ratio);
  }, [ratio, reduce, progress]);
  useEffect(() => {
    if (reduce) width.jump(thick);
    else width.set(thick);
  }, [thick, reduce, width]);

  // Ring band as a radial mask; all sizes are percentages so the ring scales.
  const mask = useTransform(width, (w) => {
    const inner = (1 - (2 * w) / size) * 100;
    return `radial-gradient(farthest-side, transparent ${inner}%, black calc(${inner}% + 0.6px))`;
  });
  const capSize = useTransform(width, (w) => `${(w / size) * 100}%`);

  const arc = useTransform(progress, (p) => {
    const deg = lapFraction(p) * 360;
    return `conic-gradient(from 0deg, ${start} 0deg, ${end} ${deg}deg, transparent ${deg}deg)`;
  });
  const fullLap = useTransform(progress, (p): number => (p > 1 ? 1 : 0));
  const startCap = useTransform(progress, (p): number => (p > 0.002 ? 1 : 0));
  const endCap = useTransform(progress, (p): number => (p > 0.002 ? 1 : 0));
  // The overlap shadow fades in as the arc closes in on its own start.
  const shadow = useTransform(progress, (p): number =>
    p > 1 ? 1 : p > 0.85 ? (p - 0.85) / 0.15 : 0,
  );
  const rotate = useTransform(progress, (p) => lapFraction(p) * 360);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={Math.min(value, target)}
      aria-valuetext={`${value} of ${target}`}
      className={`relative aspect-square w-full ${className}`}
      style={{ maxWidth: size }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-[filter] duration-500"
        style={{
          filter: hit
            ? "drop-shadow(0 0 18px color-mix(in oklab, var(--lime) 45%, transparent))"
            : "none",
        }}
      >
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ maskImage: mask, WebkitMaskImage: mask }}
        >
          {/* Track: a faint tint of the ring colour */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: hit
                ? "color-mix(in oklab, var(--lime) 18%, var(--surface-2))"
                : "color-mix(in oklab, var(--primary) 10%, var(--surface-2))",
            }}
          />
          {/* Completed lap(s) underneath the current one */}
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{
              opacity: fullLap,
              background: `conic-gradient(from 0deg, ${start}, ${end})`,
            }}
          />
          {/* Current lap */}
          <motion.div className="absolute inset-0 rounded-full" style={{ background: arc }} />
          {/* Rounded start. Past 100% it also hides the colour seam at 12 o'clock. */}
          <Cap size={capSize} color={start} opacity={startCap} />
          {/* Rounded end, with a shadow falling on the lap underneath */}
          <motion.div className="absolute inset-0" style={{ rotate }}>
            <Cap size={capSize} color={end} opacity={endCap} shadow={shadow} />
          </motion.div>
          {/* Start arrow always on top, like a lap marker */}
          <Arrow
            size={capSize}
            opacity={endCap}
            color={overDepth(value, target) > 0.5 ? "var(--on-deep)" : "var(--on-primary)"}
          />
        </motion.div>
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

function Cap({
  size,
  color,
  opacity,
  shadow,
}: {
  size: MotionValue<string>;
  color: string;
  opacity: MotionValue<number>;
  shadow?: MotionValue<number>;
}) {
  // Shadow points along the direction of travel (local +x at 12 o'clock).
  const boxShadow = useTransform(shadow ?? opacity, (s) =>
    shadow
      ? `${4 * s}px 0 ${8 * s}px color-mix(in oklab, var(--ring-shadow) ${Math.round(s * 100)}%, transparent)`
      : "none",
  );
  return (
    <motion.span
      className="absolute top-0 left-1/2 aspect-square -translate-x-1/2 rounded-full"
      style={{ width: size, background: color, opacity, boxShadow }}
    />
  );
}

/** Small arrow at the start, pointing clockwise, like a lap marker. */
function Arrow({
  size,
  opacity,
  color,
}: {
  size: MotionValue<string>;
  opacity: MotionValue<number>;
  color: string;
}) {
  return (
    <motion.span
      className="absolute top-0 left-1/2 flex aspect-square -translate-x-1/2 items-center justify-center"
      style={{ width: size, opacity, color }}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-[58%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h13M13 6l6 6-6 6" />
      </svg>
    </motion.span>
  );
}

/** Small static ring for week strips and demo cards. */
export function MiniRing({
  value,
  target,
  size = 32,
  stroke = 4,
  dim = false,
}: {
  value: number;
  target: number;
  size?: number;
  stroke?: number;
  /** Future days: track only, faded. */
  dim?: boolean;
}) {
  const radius = (size - stroke) / 2;
  const c = 2 * Math.PI * radius;
  const f = target > 0 ? Math.min(value / target, 1) : 0;
  const hit = value >= target && target > 0;
  const green = limeForOver(value, target, 0.75);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      className={`-rotate-90 ${dim ? "opacity-40" : ""}`}
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={hit ? green : "color-mix(in oklab, var(--primary) 14%, var(--surface-2))"}
        strokeWidth={stroke}
      />
      {!hit && f > 0 ? (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * f} ${c}`}
        />
      ) : null}
    </svg>
  );
}
