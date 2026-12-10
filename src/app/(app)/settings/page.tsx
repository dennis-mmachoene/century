import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/server/current-user";
import { getSession, signedInWithin } from "@/features/auth/server/session";
import { REAUTH_WINDOW_SECONDS } from "@/features/settings/schemas";
import { SettingsView } from "@/features/settings/components/settings-view";

export const metadata: Metadata = { title: "Settings" };

async function Settings({
  searchParams,
}: {
  searchParams: PageProps<"/settings">["searchParams"];
}) {
  const [user, session, params] = await Promise.all([getCurrentUser(), getSession(), searchParams]);
  return (
    <SettingsView
      data={{
        name: user.name,
        email: user.email,
        deleteCheck: user.hasPassword
          ? "password"
          : signedInWithin(session, REAUTH_WINDOW_SECONDS)
            ? "google-recent"
            : "google-needed",
        // Back from "sign in with Google again": reopen the delete dialog.
        openDelete: params.delete === "1",
        dailyTarget: user.dailyTarget,
        timezone: user.timezone,
        timezones: ["UTC", ...Intl.supportedValuesOf("timeZone").filter((z) => z !== "UTC")],
      }}
    />
  );
}

function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading settings" className="flex flex-col gap-4 md:gap-6">
      <Skeleton className="h-12" />
      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="p-6">
            <div className="flex gap-4">
              <Skeleton className="size-11" />
              <div className="flex-1">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="mt-2 h-4 w-44" />
              </div>
            </div>
            <Skeleton className="mt-6 h-14" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <main id="main" tabIndex={-1} className="pb-12">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-1 font-medium text-muted">
          Your profile, target, timezone, theme and data.
        </p>
      </div>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
