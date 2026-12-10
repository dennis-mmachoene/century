import { useId } from "react";

/** Century mark: a gradient ring with a gap, echoing the daily progress ring. */
export function Logo({
  className = "",
  withText = true,
}: {
  className?: string;
  withText?: boolean;
}) {
  const id = useId();
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight ${className}`}>
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--primary)" }} />
            <stop offset="100%" style={{ stopColor: "var(--sun)" }} />
          </linearGradient>
        </defs>
        <circle cx="14" cy="14" r="10" fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle
          cx="14"
          cy="14"
          r="10"
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="48 100"
          transform="rotate(-90 14 14)"
        />
      </svg>
      {withText ? <span className="text-lg">Century</span> : null}
    </span>
  );
}
