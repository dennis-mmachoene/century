import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/features/auth/server/current-user";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { getDashboardData } from "@/features/dashboard/loader";

export const metadata: Metadata = { title: "Today" };

function greetingFor(now: Date, timeZone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now),
  );
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

async function Dashboard() {
  const user = await getCurrentUser();
  const now = new Date();
  const data = await getDashboardData(user, now);
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: user.timezone,
  }).format(now);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {greetingFor(now, user.timezone)}, {data.firstName}
        </h1>
        <p className="mt-1 font-medium text-muted">{date}</p>
      </div>
      <DashboardView data={data} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <main id="main" tabIndex={-1} className="pb-52 md:pb-12">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}
