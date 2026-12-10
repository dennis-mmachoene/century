import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/** Plain reading layout for the privacy notice and terms. */
export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line/60">
        <div className="mx-auto flex h-16 w-full max-w-[720px] items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" aria-label="Century home">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[720px] flex-1 px-4 py-10 sm:px-6"
      >
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Century
        </Link>
        <article className="legal">{children}</article>
      </main>
      <SiteFooter showAuthLinks={false} />
    </div>
  );
}
