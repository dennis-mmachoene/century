"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Friendly error state. Never shows the error message or stack to the user. */
export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 text-center"
    >
      <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-muted">
        We couldn&apos;t load this page. Your logged sets are safe. Please try again.
      </p>
      <Button onClick={reset} variant="secondary">
        <RotateCcw className="size-4" aria-hidden="true" />
        Try again
      </Button>
    </main>
  );
}
