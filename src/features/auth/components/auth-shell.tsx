import Link from "next/link";
import type { ReactNode } from "react";
import { Blob, Dots } from "@/components/decor";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/** Centered card on the cream background, with a colourful glow behind it. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="relative flex flex-1 flex-col overflow-x-clip">
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Century home">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="relative flex flex-1 flex-col items-center justify-center px-4 pt-6 pb-16"
      >
        <div className="relative w-full max-w-md">
          <Blob tone="sun" className="-top-40 -left-48 size-[30rem]" strength={50} />
          <Blob tone="primary" className="-right-48 -bottom-32 size-[30rem]" strength={30} />
          <Blob tone="violet" className="top-1/3 -right-40 size-72" strength={14} />
          <Dots className="-inset-24" />

          <div className="relative text-center">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 text-lg text-muted">{subtitle}</p>
          </div>
          <Card className="relative mt-8 p-6 shadow-pop sm:p-8">{children}</Card>
          <p className="relative mt-6 text-center text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-semibold tracking-widest text-muted uppercase">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function FormSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <Skeleton className="h-14 rounded-full" />
      <Skeleton className="mx-auto h-4 w-16" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-14" />
        </div>
      ))}
      <Skeleton className="mt-2 h-14 rounded-full" />
    </div>
  );
}
