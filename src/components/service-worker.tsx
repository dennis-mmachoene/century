"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js, which shows an offline page instead of the
 * browser's error. Production only, so development never serves stale files.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Not supported or blocked: the app works the same without it.
    });
  }, []);
  return null;
}
