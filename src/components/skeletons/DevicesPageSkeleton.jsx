import { Skeleton } from "@/components/ui/skeleton";

export default function DevicesPageSkeleton() {
  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <Skeleton className="h-7 w-24" />
          <Skeleton className="mt-1 h-4 w-44" />
        </div>
        <Skeleton className="h-8 w-28 rounded-md" />
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))" }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex min-w-[350px] flex-col rounded-xl border border-border p-3">
            <div className="flex items-start justify-between">
              <div>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="mt-1 h-3 w-28" />
              </div>
              <div className="flex items-center gap-1">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-7 w-7 rounded-md" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/40 p-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="mt-auto h-9 w-full rounded-md" />
          </div>
        ))}
      </div>

      <Skeleton className="mb-2 mt-6 h-5 w-48" />

      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-3">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="mt-1 h-3 w-64" />
          </div>
        ))}
      </div>
    </div>
  );
}
