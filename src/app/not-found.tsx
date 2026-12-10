import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center"
    >
      <Logo withText={false} />
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted">That link doesn&apos;t go anywhere in Century.</p>
      <Link href="/" className={buttonClasses({ pill: true })}>
        Go to Century
      </Link>
    </main>
  );
}
