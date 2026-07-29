import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilePageSkeleton() {
  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <Skeleton className="h-7 w-24" />
          <Skeleton className="mt-1 h-4 w-36" />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="mt-1 h-4 w-44" />
            <Skeleton className="mt-1 h-4 w-28" />
          </div>
          <Skeleton className="h-8 w-8 rounded-md" />
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-card p-4">
        <Skeleton className="mb-3 h-5 w-24" />
        <div className="space-y-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-lg bg-muted/50 p-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-1 h-3 w-full" />
              <Skeleton className="mt-1 h-3 w-32" />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col items-center gap-3">
          <Skeleton className="h-28 w-28 rounded-full" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>

      <Skeleton className="mt-4 h-10 w-full rounded-md" />
    </div>
  );
}
