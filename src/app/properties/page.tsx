import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ListingResults, ListingResultsSkeleton } from "@/components/listings/listing-results";
import { MapResults } from "@/components/listings/map-results";
import { MobileFilters } from "@/components/listings/mobile-filters";
import { PropertyFilters } from "@/components/listings/property-filters";
import { SortSelect } from "@/components/listings/sort-select";
import { ViewToggle } from "@/components/listings/view-toggle";
import { ListingsMapSkeleton } from "@/components/map/listings-map";
import {
  countActiveFilters,
  filtersKey,
  listingHeading,
  parseMapBounds,
  parsePropertyFilters,
} from "@/lib/property-filters";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Results depend on the query string and change often.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const filters = parsePropertyFilters(await searchParams);
  const heading = listingHeading(filters);
  return {
    title:
      filters.view === "map"
        ? `${heading} — Map`
        : filters.page > 1
          ? `${heading} — Page ${filters.page}`
          : heading,
    description: `Browse verified ${heading.toLowerCase()} with photos, prices in PKR and direct agent contact.`,
  };
}

export default async function PropertiesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parsePropertyFilters(params);
  // Only the map uses the area from a shared "Search this area" link.
  const bounds = filters.view === "map" ? parseMapBounds(params) : undefined;
  const key = filtersKey(filters);
  const activeCount = countActiveFilters(filters);
  const boundsKey = bounds ? `${bounds.north},${bounds.south},${bounds.east},${bounds.west}` : "";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Properties</span>
      </nav>
      <h1 className="mb-8 text-center text-2xl font-bold tracking-tight text-balance sm:text-3xl">{listingHeading(filters)}</h1>

      <div className="grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-20 rounded-xl border bg-card p-5 shadow-xs">
            <h2 className="mb-4 text-center font-semibold">Filters</h2>
            <PropertyFilters key={key} filters={filters} />
          </div>
        </aside>

        <section className="min-w-0 space-y-5" aria-label="Search results">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <MobileFilters filters={filters} activeCount={activeCount} />
            <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
              <ViewToggle filters={filters} />
              {/* Sorting only changes the order of cards, so it's hidden on the map. */}
              {filters.view === "list" && <SortSelect filters={filters} />}
            </div>
          </div>

          {/* A new key per filter set shows the skeleton while the next results load. */}
          {filters.view === "map" ? (
            <Suspense key={`map:${key}:${boundsKey}`} fallback={<ListingsMapSkeleton />}>
              <MapResults filters={filters} bounds={bounds} />
            </Suspense>
          ) : (
            <Suspense key={key} fallback={<ListingResultsSkeleton />}>
              <ListingResults filters={filters} />
            </Suspense>
          )}
        </section>
      </div>
    </div>
  );
}
