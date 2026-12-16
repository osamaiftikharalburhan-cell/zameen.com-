import type { AreaUnit, PropertyType, Purpose } from "@prisma/client";
import { z } from "zod";

import {
  CITIES,
  PROPERTY_TYPE_PLURALS,
  PROPERTY_TYPES,
  type City,
} from "@/lib/constants";

/**
 * Listing filters, shared by the /properties page, GET /api/properties,
 * the filter sidebar and pagination links. Everything lives in the URL so
 * search results are shareable.
 *
 * Parsing is lenient: an invalid value (e.g. `?minPrice=abc`) is ignored
 * instead of breaking the page.
 */

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

/** How results are shown: a card grid (default) or markers on a map. */
export const VIEW_OPTIONS = ["list", "map"] as const;
export type ListingView = (typeof VIEW_OPTIONS)[number];

/** Bedroom filter means "at least N"; 5 shows as "5+". */
export const BEDROOM_OPTIONS = [1, 2, 3, 4, 5] as const;

export type PropertyFilters = {
  purpose?: Purpose;
  city?: City;
  locality?: string;
  type?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  /** Minimum number of bedrooms. */
  beds?: number;
  minArea?: number;
  maxArea?: number;
  /** Unit that minArea / maxArea are expressed in. */
  areaUnit: AreaUnit;
  verified: boolean;
  sort: SortValue;
  page: number;
  /** List or map view. Kept in the URL (?view=map) so map links are shareable. */
  view: ListingView;
};

export const DEFAULT_FILTERS: PropertyFilters = {
  areaUnit: "MARLA",
  verified: false,
  sort: "newest",
  page: 1,
  view: "list",
};

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

function read(params: RawParams, key: string): string | undefined {
  const value = params instanceof URLSearchParams ? params.get(key) : params[key];
  const first = Array.isArray(value) ? value[0] : value;
  const trimmed = first?.trim();
  return trimmed ? trimmed : undefined;
}

function parseWith<T>(schema: z.ZodType<T>, value: string | undefined): T | undefined {
  if (value === undefined) return undefined;
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}

const purposeSchema = z.enum(["SALE", "RENT"]);
const typeSchema = z.enum(PROPERTY_TYPES as [PropertyType, ...PropertyType[]]);
const areaUnitSchema = z.enum(["MARLA", "KANAL", "SQFT", "SQYD"]);
const sortSchema = z.enum(SORT_OPTIONS.map((o) => o.value) as [SortValue, ...SortValue[]]);
const priceSchema = z.coerce.number().int().positive().max(100_000_000_000);
const areaSchema = z.coerce.number().positive().max(1_000_000);
const bedsSchema = z.coerce.number().int().min(1).max(10);
const pageSchema = z.coerce.number().int().min(1).max(10_000);
const viewSchema = z.enum(VIEW_OPTIONS);
const latitudeSchema = z.coerce.number().min(-90).max(90);
const longitudeSchema = z.coerce.number().min(-180).max(180);

/** Case-insensitive match against the supported cities ("lahore" → "Lahore"). */
export function toCity(value: string | undefined): City | undefined {
  if (!value) return undefined;
  return CITIES.find((c) => c.toLowerCase() === value.toLowerCase());
}

/** Returns [min, max] with the two swapped if the user entered them the wrong way round. */
function orderRange(
  min: number | undefined,
  max: number | undefined,
): [number | undefined, number | undefined] {
  if (min !== undefined && max !== undefined && min > max) return [max, min];
  return [min, max];
}

export function parsePropertyFilters(params: RawParams): PropertyFilters {
  const [minPrice, maxPrice] = orderRange(
    parseWith(priceSchema, read(params, "minPrice")),
    parseWith(priceSchema, read(params, "maxPrice")),
  );
  const [minArea, maxArea] = orderRange(
    parseWith(areaSchema, read(params, "minArea")),
    parseWith(areaSchema, read(params, "maxArea")),
  );
  const locality = read(params, "locality")?.slice(0, 100);
  const verified = read(params, "verified");

  return {
    purpose: parseWith(purposeSchema, read(params, "purpose")?.toUpperCase()),
    city: toCity(read(params, "city")),
    locality,
    type: parseWith(typeSchema, read(params, "type")?.toUpperCase()),
    minPrice,
    maxPrice,
    beds: parseWith(bedsSchema, read(params, "beds")),
    minArea,
    maxArea,
    areaUnit:
      parseWith(areaUnitSchema, read(params, "areaUnit")?.toUpperCase()) ??
      DEFAULT_FILTERS.areaUnit,
    verified: verified === "true" || verified === "1",
    sort: parseWith(sortSchema, read(params, "sort")) ?? DEFAULT_FILTERS.sort,
    page: parseWith(pageSchema, read(params, "page")) ?? DEFAULT_FILTERS.page,
    view: parseWith(viewSchema, read(params, "view")?.toLowerCase()) ?? DEFAULT_FILTERS.view,
  };
}

/** Visible map area, used by "Search this area" and GET /api/properties. */
export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

/**
 * Reads `north`, `south`, `east`, `west` from the URL. All four must be valid
 * (north > south, east > west), otherwise the bounds are ignored.
 *
 * Bounds are kept out of `PropertyFilters` on purpose: changing a filter builds
 * a fresh link without them, so a new search isn't stuck in an old map area.
 */
export function parseMapBounds(params: RawParams): MapBounds | undefined {
  const north = parseWith(latitudeSchema, read(params, "north"));
  const south = parseWith(latitudeSchema, read(params, "south"));
  const east = parseWith(longitudeSchema, read(params, "east"));
  const west = parseWith(longitudeSchema, read(params, "west"));
  if (north === undefined || south === undefined || east === undefined || west === undefined) {
    return undefined;
  }
  if (north <= south || east <= west) return undefined;
  return { north, south, east, west };
}

/** Copy of `params` with the bounds added (5 decimals ≈ 1 m is plenty). */
export function withMapBounds(params: URLSearchParams, bounds: MapBounds): URLSearchParams {
  const next = new URLSearchParams(params);
  next.set("north", bounds.north.toFixed(5));
  next.set("south", bounds.south.toFixed(5));
  next.set("east", bounds.east.toFixed(5));
  next.set("west", bounds.west.toFixed(5));
  return next;
}

/** Serializes filters back to URL params, leaving out defaults to keep links short. */
export function filtersToSearchParams(filters: PropertyFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.purpose) params.set("purpose", filters.purpose);
  if (filters.city) params.set("city", filters.city);
  if (filters.locality) params.set("locality", filters.locality);
  if (filters.type) params.set("type", filters.type);
  if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  if (filters.beds !== undefined) params.set("beds", String(filters.beds));
  if (filters.minArea !== undefined) params.set("minArea", String(filters.minArea));
  if (filters.maxArea !== undefined) params.set("maxArea", String(filters.maxArea));
  if (
    (filters.minArea !== undefined || filters.maxArea !== undefined) &&
    filters.areaUnit !== DEFAULT_FILTERS.areaUnit
  ) {
    params.set("areaUnit", filters.areaUnit);
  }
  if (filters.verified) params.set("verified", "true");
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  if (filters.view !== DEFAULT_FILTERS.view) params.set("view", filters.view);
  return params;
}

/** `/properties?...` for the given filters, with optional overrides (e.g. a page number). */
export function propertiesHref(filters: PropertyFilters, patch: Partial<PropertyFilters> = {}): string {
  const query = filtersToSearchParams({ ...filters, ...patch }).toString();
  return query ? `/properties?${query}` : "/properties";
}

/** Stable key for the current filter set (used to reset client state / Suspense on change). */
export function filtersKey(filters: PropertyFilters): string {
  return filtersToSearchParams(filters).toString();
}

/** Number of narrowing filters applied (sort, page and view don't count). */
export function countActiveFilters(filters: PropertyFilters): number {
  return [
    filters.purpose,
    filters.city,
    filters.locality,
    filters.type,
    filters.minPrice ?? filters.maxPrice,
    filters.beds,
    filters.minArea ?? filters.maxArea,
    filters.verified ? true : undefined,
  ].filter((v) => v !== undefined).length;
}

/** "Houses for Sale in DHA Phase 6, Lahore" — used for the H1 and page title. */
export function listingHeading(filters: PropertyFilters): string {
  const what = filters.type ? PROPERTY_TYPE_PLURALS[filters.type] : "Properties";
  const purpose = filters.purpose === "SALE" ? " for Sale" : filters.purpose === "RENT" ? " for Rent" : "";
  const where = filters.city
    ? filters.locality
      ? `${filters.locality}, ${filters.city}`
      : filters.city
    : filters.locality
      ? filters.locality
      : "Pakistan";
  return `${what}${purpose} in ${where}`;
}
