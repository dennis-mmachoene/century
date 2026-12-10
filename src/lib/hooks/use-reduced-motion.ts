"use client";

import { useReducedMotion as useFramerReducedMotion } from "framer-motion";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * "Does the user prefer reduced motion?", safe for server rendering.
 *
 * The server can't know the device setting, so it renders as if motion is
 * allowed. Framer's own hook would answer `true` on the very first client
 * render, which makes the HTML mismatch (a hydration error). This waits until
 * after hydration before reporting the real preference.
 */
export function useReducedMotion(): boolean {
  const prefersReduced = useFramerReducedMotion();
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  return hydrated && Boolean(prefersReduced);
}
