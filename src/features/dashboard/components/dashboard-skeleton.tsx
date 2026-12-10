import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Matches the dashboard layout so nothing jumps when data arrives. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading your dashboard">
      <div className="mb-6 flex flex-col gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-40" />
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-6">
        <div className="flex flex-col gap-4 md:gap-6">
          <Card className="flex justify-center p-8">
            <Skeleton className="aspect-square w-full max-w-[300px] rounded-full" />
          </Card>
          <Card className="hidden p-5 md:block">
            <Skeleton className="h-6 w-24" />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 rounded-full" />
              ))}
            </div>
            <Skeleton className="mt-2 h-12" />
          </Card>
        </div>
        <div className="flex flex-col gap-4 md:gap-6">
          <Card className="p-5">
            <Skeleton className="h-6 w-32" />
            <div className="mt-5 grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }, (_, i) => (
                <Skeleton key={i} className="mx-auto size-9 rounded-full" />
              ))}
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36 rounded-[24px]" />
            ))}
          </div>
          <Card className="p-5">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="mt-4 h-8" />
            <Skeleton className="mt-2 h-8" />
          </Card>
        </div>
      </div>
    </div>
  );
}
