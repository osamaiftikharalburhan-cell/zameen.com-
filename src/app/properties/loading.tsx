import { ListingResultsSkeleton } from "@/components/listings/listing-results";
import { Skeleton } from "@/components/ui/skeleton";

export default function PropertiesLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10" aria-busy="true">
      <Skeleton className="mb-3 h-4 w-32" />
      <Skeleton className="mx-auto mb-8 h-9 w-72 max-w-full" />
      <div className="grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="hidden space-y-5 rounded-xl border p-5 lg:block">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
        <div className="space-y-5">
          <div className="flex justify-between">
            <Skeleton className="h-9 w-24 lg:invisible" />
            <Skeleton className="h-9 w-[190px]" />
          </div>
          <ListingResultsSkeleton />
        </div>
      </div>
    </div>
  );
}
