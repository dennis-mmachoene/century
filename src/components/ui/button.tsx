import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-solid";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Fully rounded pill instead of the default 16px radius. */
  pill?: boolean;
  className?: string;
}

const base =
  "relative inline-flex select-none items-center whitespace-nowrap justify-center gap-2 font-semibold tracking-tight " +
  "transition-[background-color,border-color,color,transform,box-shadow] duration-200 " +
  "ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-95 " +
  "disabled:pointer-events-none disabled:opacity-50 " +
  "motion-reduce:transition-colors motion-reduce:active:scale-100";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary shadow-[0_8px_20px_-8px_var(--primary)] hover:brightness-105 hover:shadow-[0_10px_24px_-8px_var(--primary)]",
  secondary: "border border-line bg-surface text-ink shadow-card hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  danger:
    "bg-danger-tint text-danger-strong hover:bg-danger hover:text-white dark:hover:text-on-primary",
  /** Final, irreversible confirmations. White on red in light, ink on red in dark (AA both). */
  "danger-solid": "bg-danger text-white hover:brightness-110 dark:text-on-primary",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-11 px-4 text-sm", // 44px: minimum tap target
  md: "h-12 px-5 text-[15px]",
  lg: "h-14 px-7 text-base",
};

/** Class string for any element that should look like a button (e.g. a Link). */
export function buttonClasses({
  variant = "primary",
  size = "md",
  pill = false,
  className = "",
}: ButtonStyle = {}): string {
  return [base, variants[variant], sizes[size], pill ? "rounded-full" : "rounded-2xl", className]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant,
  size,
  pill,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle) {
  return (
    <button type={type} className={buttonClasses({ variant, size, pill, className })} {...props} />
  );
}

/** Square icon-only button. Always pass an aria-label. */
export function IconButton({
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string }) {
  return (
    <button
      type={type}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-muted transition-[background-color,color,transform] duration-200 hover:bg-surface-2 hover:text-ink active:scale-90 motion-reduce:active:scale-100 ${className}`}
      {...props}
    />
  );
}
