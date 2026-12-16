import { ListingsMap } from "@/components/map/listings-map";
import { CITY_COORDINATES, PAKISTAN_CENTER } from "@/lib/constants";
import type { MapBounds, PropertyFilters } from "@/lib/property-filters";
import { searchMapProperties } from "@/lib/queries/properties";

/** Map view of the search results (server part: loads the first set of markers). */
export async function MapResults({
  filters,
  bounds,
}: {
  filters: PropertyFilters;
  bounds?: MapBounds;
}) {
  const initial = await searchMapProperties(filters, bounds);

  return (
    <ListingsMap
      filters={filters}
      initial={initial}
      initialBounds={bounds ?? null}
      fallbackCenter={filters.city ? CITY_COORDINATES[filters.city] : PAKISTAN_CENTER}
      fallbackZoom={filters.city ? 12 : 5}
    />
  );
}
