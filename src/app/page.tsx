import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Flame, Hand, Repeat2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Blob, Dots } from "@/components/decor";
import { Logo } from "@/components/logo";
import { buttonClasses } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { DeletedNotice } from "@/features/landing/deleted-notice";
import { DemoCard } from "@/features/landing/demo-card";

/** Public landing page. Static, except the theme toggle and the demo card. */

const STEPS: { title: string; body: string; icon: LucideIcon; tint: string; ink: string }[] = [
  {
    title: "Tap a set",
    body: "Finished ten? One tap logs it. Custom amounts take two.",
    icon: Hand,
    tint: "bg-primary-tint",
    ink: "text-primary-strong",
  },
  {
    title: "Watch the ring fill",
    body: "Every set closes the gap. You always know exactly what's left.",
    icon: Repeat2,
    tint: "bg-sun-tint",
    ink: "text-sun-strong",
  },
  {
    title: "Build your streak",
    body: "Hit 100, keep the flame going, and see the habit stack up.",
    icon: Flame,
    tint: "bg-lime-tint",
    ink: "text-lime-strong",
  },
];

/** 10 blocks of 10: warm colours building up to lime. */
const BLOCKS = [
  "bg-primary",
  "bg-primary",
  "bg-primary",
  "bg-[color-mix(in_oklab,var(--primary)_60%,var(--sun))]",
  "bg-[color-mix(in_oklab,var(--primary)_35%,var(--sun))]",
  "bg-sun",
  "bg-sun",
  "bg-[color-mix(in_oklab,var(--sun)_55%,var(--lime))]",
  "bg-[color-mix(in_oklab,var(--sun)_25%,var(--lime))]",
  "bg-lime",
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" aria-label="Century home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/sign-in"
              className={buttonClasses({
                variant: "ghost",
                size: "sm",
                className: "max-sm:hidden",
              })}
            >
              Sign in
            </Link>
            <Link href="/sign-up" className={buttonClasses({ size: "sm", pill: true })}>
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <Suspense fallback={null}>
        <DeletedNotice />
      </Suspense>

      <main id="main" tabIndex={-1} className="flex-1">
        {/* Hero */}
        <section className="relative">
          <Blob tone="sun" className="-top-40 left-[-10%] size-[36rem]" strength={45} />
          <Blob tone="primary" className="top-20 right-[-15%] size-[40rem]" strength={26} />
          <Blob tone="pink" className="bottom-[-10rem] left-1/3 size-[26rem]" strength={16} />
          <Dots className="inset-0" />

          <div className="relative mx-auto grid w-full max-w-[1100px] items-center gap-12 px-4 pt-12 pb-20 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pt-20 md:pb-28">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold shadow-card">
                <Flame className="size-4 fill-sun text-sun-strong" aria-hidden="true" />
                100 push-ups a day
              </p>
              <h1 className="mt-6 text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-6xl md:text-[3.4rem] lg:text-7xl">
                Log every set.
                <br />
                Watch the{" "}
                <span className="relative whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-[-0.08em] bottom-[0.06em] h-[0.38em] -skew-x-6 rounded-md bg-sun dark:bg-[color-mix(in_oklab,var(--primary)_55%,transparent)]"
                  />
                  <span className="relative">ring close.</span>
                </span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
                Century is a bright, fast tracker for your daily push-ups. Tap once after each set,
                see exactly what&apos;s left, and build a streak you&apos;re proud of.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/sign-up" className={buttonClasses({ size: "lg", pill: true })}>
                  Start your century
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Link>
                <Link
                  href="/sign-in"
                  className={buttonClasses({ variant: "secondary", size: "lg", pill: true })}
                >
                  I have an account
                </Link>
              </div>
              <p className="mt-6 text-sm font-medium text-muted">
                Free · Works great on your phone · Light and dark
              </p>
            </div>

            <div className="relative flex justify-center md:justify-end">
              <Blob
                tone="lime"
                className="top-1/2 left-1/2 size-[24rem] -translate-1/2"
                strength={30}
              />
              <DemoCard />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          aria-labelledby="how-heading"
          className="mx-auto w-full max-w-[1100px] px-4 py-16 sm:px-6 md:py-24"
        >
          <p className="text-sm font-bold tracking-widest text-primary-strong uppercase">
            How it works
          </p>
          <h2 id="how-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Three taps from zero to habit.
          </h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3 md:gap-6">
            {STEPS.map(({ title, body, icon: Icon, tint, ink }, i) => (
              <li
                key={title}
                className="rounded-[24px] border border-line bg-surface p-6 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex size-12 items-center justify-center rounded-2xl ${tint}`}
                  >
                    <Icon className={`size-6 ${ink}`} aria-hidden="true" strokeWidth={2.25} />
                  </span>
                  <span className="text-sm font-bold text-muted tabular" aria-hidden="true">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 100 = 10 x 10 band */}
        <section aria-labelledby="hundred-heading" className="px-4 sm:px-6">
          <div className="relative mx-auto w-full max-w-[1100px] overflow-hidden rounded-[32px] bg-ink px-6 py-12 text-bg sm:px-12 md:py-16 dark:border dark:border-line dark:bg-surface dark:text-ink">
            <Blob tone="primary" className="-top-32 -right-24 size-96" strength={40} />
            <div className="relative grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
              <div>
                <h2 id="hundred-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
                  100 is just ten sets of ten.
                </h2>
                <p className="mt-3 max-w-md text-lg leading-relaxed opacity-75">
                  Spread them across the day. Before breakfast, between meetings, while the kettle
                  boils. The ring does the counting.
                </p>
              </div>
              <div>
                <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10" aria-label="Ten sets of ten">
                  {BLOCKS.map((cls, i) => (
                    <li
                      key={i}
                      className={`flex aspect-[3/4] items-end justify-center rounded-xl pb-2 text-sm font-bold text-on-primary tabular ${cls}`}
                    >
                      <span className="sr-only">Set {i + 1}: </span>
                      {(i + 1) * 10}
                    </li>
                  ))}
                </ol>
                <p className="mt-4 flex items-center justify-between text-sm font-semibold opacity-75">
                  <span>0</span>
                  <span>Target hit at 100</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto w-full max-w-[1100px] px-4 py-20 text-center sm:px-6 md:py-28">
          <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Your first set counts the most.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-lg text-muted">
            It takes ten seconds to sign up and one tap to log.
          </p>
          <Link
            href="/sign-up"
            className={buttonClasses({ size: "lg", pill: true, className: "mt-8" })}
          >
            Get started free
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6">
          <Logo className="text-ink" />
          <nav aria-label="Footer" className="flex gap-6">
            <Link href="/sign-in" className="hover:text-ink">
              Sign in
            </Link>
            <Link href="/sign-up" className="hover:text-ink">
              Create account
            </Link>
          </nav>
          <p>© 2026 Century</p>
        </div>
      </footer>
    </div>
  );
}
