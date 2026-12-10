"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "@/lib/hooks/use-online";

/** Tells people why buttons stopped working when the connection drops. */
export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status" aria-live="polite">
      {online ? null : (
        <p className="mb-4 flex items-center gap-2 rounded-2xl bg-sun-tint px-4 py-3 text-sm font-medium">
          <WifiOff className="size-4 shrink-0" aria-hidden="true" />
          You&apos;re offline. Logging is paused until you reconnect.
        </p>
      )}
    </div>
  );
}
