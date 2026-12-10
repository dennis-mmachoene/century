import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/auth/server/current-user";
import { HistoryView } from "@/features/history/components/history-view";
import { getHistoryData } from "@/features/history/loader";

export const metadata: Metadata = { title: "History" };

async function History() {
  const user = await getCurrentUser();
  return <HistoryView data={await getHistoryData(user)} />;
}

function HistorySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading history"
      className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-6"
    >
      <Card className="p-3 sm:p-6">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="mt-2 h-4 w-32" />
        <div className="mt-6 grid grid-cols-7 gap-0.5 sm:gap-1.5">
          {Array.from({ length: 35 }, (_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      </Card>
      <Card className="p-6">
        <Skeleton className="h-5 w-28" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="mt-4 h-6" />
        ))}
      </Card>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <main id="main" tabIndex={-1} className="pb-12">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">History</h1>
        <p className="mt-1 font-medium text-muted">Your daily totals, streaks and best days.</p>
      </div>
      <Suspense fallback={<HistorySkeleton />}>
        <History />
      </Suspense>
    </main>
  );
}
