import type { HTMLAttributes, ReactNode } from "react";

export type CardTone = "plain" | "primary" | "sun" | "lime" | "violet" | "pink";

const tones: Record<CardTone, string> = {
  plain: "bg-surface border-line",
  primary: "bg-primary-tint border-transparent",
  sun: "bg-sun-tint border-transparent",
  lime: "bg-lime-tint border-transparent",
  violet: "bg-violet-tint border-transparent",
  pink: "bg-pink-tint border-transparent",
};

/** The basic 24px-radius surface. Use `as="section"` with a heading for landmarks. */
export function Card({
  tone = "plain",
  as: Tag = "div",
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  tone?: CardTone;
  as?: "div" | "section" | "article" | "aside";
  children?: ReactNode;
}) {
  return (
    <Tag className={`rounded-[24px] border shadow-card ${tones[tone]} ${className}`} {...props}>
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  action,
  id,
}: {
  title: ReactNode;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="text-base font-semibold tracking-tight">
        {title}
      </h2>
      {action}
    </div>
  );
}
