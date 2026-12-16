import { PropertyGridSkeleton } from "@/components/property/property-card-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Generic public page: title, intro line and a property grid. */
export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10" aria-busy="true" aria-label="Loading">
      <Skeleton className="mb-3 h-4 w-32" />
      <Skeleton className="mx-auto mb-2 h-9 w-80 max-w-full" />
      <Skeleton className="mx-auto mb-8 h-4 w-96 max-w-full" />
      <PropertyGridSkeleton count={8} />
    </div>
  );
}

/** Dashboard / admin page body (their layout already renders the heading and nav). */
export function PanelSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-xl border p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border">
        <div className="border-b p-4">
          <Skeleton className="h-5 w-40" />
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b p-4 last:border-b-0">
            <Skeleton className="size-12 shrink-0 rounded-md" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="hidden h-8 w-24 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Public agent profile: header card + listings grid. */
export function ProfileSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10" aria-busy="true" aria-label="Loading">
      <div className="mb-10 flex flex-col items-center gap-5 rounded-xl border p-6">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="flex w-full flex-col items-center space-y-3">
          <Skeleton className="h-7 w-56 max-w-full" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      </div>
      <Skeleton className="mx-auto mb-5 h-6 w-40" />
      <PropertyGridSkeleton count={4} />
    </div>
  );
}
