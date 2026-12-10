import { Suspense } from "react";
import Link from "next/link";
import { AppNav } from "@/components/app-nav";
import { Logo } from "@/components/logo";
import { OfflineBanner } from "@/components/offline-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/features/auth/server/current-user";

async function AccountMenu() {
  const user = await getCurrentUser();
  return <UserMenu name={user.name} email={user.email} signOutAction={signOutAction} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col px-4 pt-4 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-y-3">
        <Link href="/dashboard" aria-label="Century, today">
          <Logo />
        </Link>
        <AppNav className="order-last w-full sm:order-none sm:w-auto [&>ul]:justify-between sm:[&>ul]:justify-start" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<Skeleton className="size-11 rounded-full" />}>
            <AccountMenu />
          </Suspense>
        </div>
      </header>
      <OfflineBanner />
      {children}
    </div>
  );
}
