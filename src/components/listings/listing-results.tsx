import { SearchXIcon } from "lucide-react";
import Link from "next/link";

import { Pagination } from "@/components/listings/pagination";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyCardSkeleton } from "@/components/property/property-card-skeleton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  countActiveFilters,
  DEFAULT_FILTERS,
  propertiesHref,
  type PropertyFilters,
} from "@/lib/property-filters";
import { searchProperties } from "@/lib/queries/properties";

const GRID = "grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

function EmptyState({ filters }: { filters: PropertyFilters }) {
  const hasFilters = countActiveFilters(filters) > 0;
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <SearchXIcon className="size-7" />
      </span>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">No properties found</h2>
        <p className="max-w-md text-muted-foreground">
          {hasFilters
            ? "No listings match these filters. Try removing a few, widening the price range or choosing another locality."
            : "There are no listings yet. Please check back soon."}
        </p>
      </div>
      {hasFilters && (
        <Button asChild variant="outline">
          <Link href={propertiesHref({ ...DEFAULT_FILTERS })}>Clear all filters</Link>
        </Button>
      )}
    </div>
  );
}

export async function ListingResults({ filters }: { filters: PropertyFilters }) {
  const { items, total, page, pageSize, totalPages } = await searchProperties(filters);

  if (total === 0) return <EmptyState filters={filters} />;

  // e.g. ?page=99 on a 3-page result.
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
        <p className="text-muted-foreground">This page has no results.</p>
        <Button asChild variant="outline">
          <Link href={propertiesHref(filters, { page: 1 })}>Go to the first page</Link>
        </Button>
      </div>
    );
  }

  const from = (page - 1) * pageSize + 1;
  const to = from + items.length - 1;

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing{" "}
        <span className="font-medium text-foreground">
          {from}–{to}
        </span>{" "}
        of <span className="font-medium text-foreground">{total.toLocaleString("en-PK")}</span>{" "}
        {total === 1 ? "property" : "properties"}
      </p>

      <div className={GRID}>
        {items.map((property, i) => (
          <PropertyCard key={property.id} property={property} priority={i < 3} />
        ))}
      </div>

      <Pagination filters={filters} totalPages={totalPages} />
    </div>
  );
}

export function ListingResultsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading properties">
      <Skeleton className="h-5 w-48" />
      <div className={GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
