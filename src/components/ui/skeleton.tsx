/** Placeholder block shown while content loads. Hidden from screen readers. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none ${className}`}
    />
  );
}
