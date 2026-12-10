"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** True only after hydration, so the server and the first client render match. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** The browser's IANA timezone. Empty during server rendering. */
export function useDetectedTimeZone(): string {
  return useSyncExternalStore(
    noop,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "",
  );
}
