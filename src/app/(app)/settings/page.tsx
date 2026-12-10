import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/server/current-user";
import { SettingsView } from "@/features/settings/components/settings-view";

export const metadata: Metadata = { title: "Settings" };

async function Settings() {
  const user = await getCurrentUser();
  return (
    <SettingsView
      data={{
        name: user.name,
        email: user.email,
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

export default function SettingsPage() {
  return (
    <main id="main" tabIndex={-1} className="pb-12">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-1 font-medium text-muted">Make Century yours.</p>
      </div>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}
