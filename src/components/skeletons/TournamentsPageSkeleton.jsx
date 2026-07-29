import { Skeleton } from "@/components/ui/skeleton";

export default function TournamentsPageSkeleton() {
  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <Skeleton className="h-7 w-32" />
          <Skeleton className="mt-1 h-4 w-52" />
        </div>
        <Skeleton className="h-8 w-36 rounded-md" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-start justify-between">
              <div>
                <Skeleton className="h-5 w-44" />
                <Skeleton className="mt-1 h-3 w-28" />
              </div>
              <Skeleton className="h-8 w-32 rounded-md" />
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-border">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <th key={j} className="px-2 py-1.5">
                        <Skeleton className="h-3 w-8" />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 4 }).map((_, j) => (
                    <tr key={j} className="border-t border-border">
                      {Array.from({ length: 5 }).map((_, k) => (
                        <td key={k} className="px-2 py-1.5">
                          <Skeleton className="mx-auto h-3 w-8" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3">
              <Skeleton className="mb-1 h-3 w-16" />
              <div className="space-y-1">
                {Array.from({ length: 3 }).map((_, j) => (
                  <Skeleton key={j} className="h-8 w-full rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Skeleton className="mb-2 mt-6 h-5 w-40" />

      <div className="space-y-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2.5">
            <div>
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-1 h-3 w-44" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
