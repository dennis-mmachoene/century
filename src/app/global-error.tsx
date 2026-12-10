"use client";

import "./globals.css";

/**
 * Last-resort error screen, used when even the main layout fails. It replaces
 * the whole page, so it has its own <html> and <body>. Never shows the error
 * details to the user.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-5 text-center text-ink">
        <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
        <p className="max-w-sm text-muted">
          Century couldn&apos;t load. Your logged sets are safe. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="h-12 rounded-full bg-primary px-6 font-semibold text-on-primary"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
