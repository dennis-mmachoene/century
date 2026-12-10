import Link from "next/link";
import { Logo } from "@/components/logo";

/** Footer for public pages: brand, legal links and who runs Century. */
export function SiteFooter({ showAuthLinks = true }: { showAuthLinks?: boolean }) {
  const link = "hover:text-ink";
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6">
        <Logo className="text-ink" />
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {showAuthLinks ? (
            <>
              <Link href="/sign-in" className={link}>
                Sign in
              </Link>
              <Link href="/sign-up" className={link}>
                Create account
              </Link>
            </>
          ) : null}
          <Link href="/privacy" className={link}>
            Privacy
          </Link>
          <Link href="/terms" className={link}>
            Terms
          </Link>
        </nav>
        <p>© 2026 Century by Open Air</p>
      </div>
    </footer>
  );
}
