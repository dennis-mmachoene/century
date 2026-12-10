/**
 * The further past the target, the deeper the green.
 * 0% over = bright lime; at double the target (+100%) it reaches `--lime-deep`.
 */

/** 0..1: how far past the target, where 1 means double the target or more. */
export function overDepth(value: number, target: number): number {
  if (target <= 0 || value <= target) return 0;
  return Math.min((value - target) / target, 1);
}

/**
 * CSS colour for a target-hit value. `maxDepth` caps how dark it gets:
 * use 0.75 where ink text sits on top (keeps contrast at 4.5:1 or better),
 * 1 for shapes with no text, like the ring.
 */
export function limeForOver(value: number, target: number, maxDepth = 1): string {
  const pct = Math.round(overDepth(value, target) * maxDepth * 100);
  return pct === 0 ? "var(--lime)" : `color-mix(in oklab, var(--lime-deep) ${pct}%, var(--lime))`;
}

/** Largest ring thickness, as a multiple of the base, so the centre number still fits. */
export const MAX_RING_THICKNESS = 1.5;

/**
 * Ring stroke width for a value. Past the target the ring thickens:
 * +100% over (200/100) is 1.25× the base, +200% (300/100) is 1.5×, then it stops growing.
 */
export function ringThickness(base: number, value: number, target: number): number {
  if (target <= 0 || value <= target) return base;
  const overRatio = (value - target) / target;
  return base * Math.min(1 + 0.25 * overRatio, MAX_RING_THICKNESS);
}
