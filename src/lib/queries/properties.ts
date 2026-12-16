import "server-only";

import type { AreaUnit, Prisma, PropertyStatus, PropertyType, Purpose } from "@prisma/client";
import { cache } from "react";

import { isFeaturedNow } from "@/lib/billing";
import { AREA_UNIT_SQFT, MAP_RESULTS_LIMIT, PROPERTIES_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import type { MapBounds, PropertyFilters } from "@/lib/property-filters";

/**
 * Plain, serializable shape passed to <PropertyCard />.
 * `price` is a number (not BigInt) so it can cross the server → client boundary.
 */
export type PropertyCardData = {
  id: string;
  title: string;
  purpose: Purpose;
  type: PropertyType;
  price: number;
  area: number;
  areaUnit: AreaUnit;
  bedrooms: number | null;
  bathrooms: number | null;
  city: string;
  locality: string;
  imageUrl: string | null;
  isVerified: boolean;
  isFeatured: boolean;
};

const cardSelect = {
  id: true,
  title: true,
  purpose: true,
  type: true,
  price: true,
  area: true,
  areaUnit: true,
  bedrooms: true,
  bathrooms: true,
  city: true,
  locality: true,
  isVerified: true,
  isFeatured: true,
  featuredUntil: true,
  images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
} satisfies Prisma.PropertySelect;

type CardRow = Prisma.PropertyGetPayload<{ select: typeof cardSelect }>;

/**
 * Moves currently-featured cards to the front, keeping the order otherwise.
 * Queries sort by the raw `isFeatured` column, which stays true until the expiry
 * cron runs; this corrects the order using the computed (expiry-aware) flag.
 */
function featuredFirst<T extends { isFeatured: boolean }>(cards: T[]): T[] {
  return [...cards.filter((c) => c.isFeatured), ...cards.filter((c) => !c.isFeatured)];
}

function toCardData({ images, price, isFeatured, featuredUntil, ...rest }: CardRow): PropertyCardData {
  return {
    ...rest,
    price: Number(price),
    isFeatured: isFeaturedNow(isFeatured, featuredUntil),
    imageUrl: images[0]?.url ?? null,
  };
}

function activeFeaturedWhere(): Prisma.PropertyWhereInput {
  return {
    isFeatured: true,
    OR: [{ featuredUntil: null }, { featuredUntil: { gt: new Date() } }],
  };
}

/** Approved listings whose featured period hasn't ended. */
export async function getFeaturedProperties(limit = 8): Promise<PropertyCardData[]> {
  const rows = await prisma.property.findMany({
    where: { status: "APPROVED", ...activeFeaturedWhere() },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCardData);
}

export async function getLatestProperties(limit = 8): Promise<PropertyCardData[]> {
  const rows = await prisma.property.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCardData);
}

/** Number of approved listings per city, as a lookup map. */
export async function getListingCountsByCity(): Promise<Record<string, number>> {
  const groups = await prisma.property.groupBy({
    by: ["city"],
    where: { status: "APPROVED" },
    _count: { _all: true },
  });
  return Object.fromEntries(groups.map((g) => [g.city, g._count._all]));
}

// ─────────────────────────────────────────────────────────────
// Search (/properties and GET /api/properties)
// ─────────────────────────────────────────────────────────────

const AREA_UNITS = Object.keys(AREA_UNIT_SQFT) as AreaUnit[];

/**
 * Area range filter across units: the range is converted to sq. ft., then
 * back into each stored unit, so "5–10 Marla" also matches "1,125–2,250 Sq. Ft.".
 */
function areaWhere(filters: PropertyFilters): Prisma.PropertyWhereInput | null {
  if (filters.minArea === undefined && filters.maxArea === undefined) return null;
  const factor = AREA_UNIT_SQFT[filters.areaUnit];
  // Small tolerance so rounding (e.g. 1 Kanal vs 20 Marla) doesn't exclude exact matches.
  const EPSILON = 1e-6;

  return {
    OR: AREA_UNITS.map((unit) => {
      const ratio = factor / AREA_UNIT_SQFT[unit];
      return {
        areaUnit: unit,
        area: {
          ...(filters.minArea !== undefined ? { gte: filters.minArea * ratio - EPSILON } : {}),
          ...(filters.maxArea !== undefined ? { lte: filters.maxArea * ratio + EPSILON } : {}),
        },
      };
    }),
  };
}

/** Listings whose pin is inside the visible map area (listings without a pin never match). */
function boundsWhere(bounds: MapBounds): Prisma.PropertyWhereInput {
  return {
    latitude: { gte: bounds.south, lte: bounds.north },
    longitude: { gte: bounds.west, lte: bounds.east },
  };
}

export function buildPropertyWhere(
  filters: PropertyFilters,
  bounds?: MapBounds,
): Prisma.PropertyWhereInput {
  const and: Prisma.PropertyWhereInput[] = [{ status: "APPROVED" }];
  if (bounds) and.push(boundsWhere(bounds));

  if (filters.purpose) and.push({ purpose: filters.purpose });
  if (filters.city) and.push({ city: filters.city });
  if (filters.locality) {
    and.push({ locality: { contains: filters.locality, mode: "insensitive" } });
  }
  if (filters.type) and.push({ type: filters.type });
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    and.push({
      price: {
        ...(filters.minPrice !== undefined ? { gte: BigInt(filters.minPrice) } : {}),
        ...(filters.maxPrice !== undefined ? { lte: BigInt(filters.maxPrice) } : {}),
      },
    });
  }
  if (filters.beds !== undefined) and.push({ bedrooms: { gte: filters.beds } });
  const area = areaWhere(filters);
  if (area) and.push(area);
  if (filters.verified) and.push({ isVerified: true });

  return { AND: and };
}

function buildOrderBy(sort: PropertyFilters["sort"]): Prisma.PropertyOrderByWithRelationInput[] {
  // `id` as the final tie-breaker keeps pagination stable.
  switch (sort) {
    case "price_asc":
      return [{ price: "asc" }, { createdAt: "desc" }, { id: "desc" }];
    case "price_desc":
      return [{ price: "desc" }, { createdAt: "desc" }, { id: "desc" }];
    case "newest":
      return [{ createdAt: "desc" }, { id: "desc" }];
  }
}

export type PropertySearchResult = {
  items: PropertyCardData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/**
 * Approved listings matching the filters, 12 per page, with currently-featured
 * listings first (each group sorted by the chosen sort).
 *
 * The result is treated as two consecutive lists — [featured..., regular...] —
 * and the requested page is sliced across them. This keeps expired featured
 * listings (featuredUntil in the past) out of the top spots.
 */
export async function searchProperties(
  filters: PropertyFilters,
  bounds?: MapBounds,
): Promise<PropertySearchResult> {
  const pageSize = PROPERTIES_PAGE_SIZE;
  const base = buildPropertyWhere(filters, bounds);
  const orderBy = buildOrderBy(filters.sort);
  const featured = activeFeaturedWhere();
  const featuredWhere: Prisma.PropertyWhereInput = { AND: [base, featured] };
  const regularWhere: Prisma.PropertyWhereInput = { AND: [base, { NOT: featured }] };

  const [featuredCount, regularCount] = await Promise.all([
    prisma.property.count({ where: featuredWhere }),
    prisma.property.count({ where: regularWhere }),
  ]);

  const total = featuredCount + regularCount;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const skip = (filters.page - 1) * pageSize;

  const featuredTake = Math.max(0, Math.min(pageSize, featuredCount - skip));
  const regularTake = pageSize - featuredTake;
  const regularSkip = Math.max(0, skip - featuredCount);

  const [featuredRows, regularRows] = await Promise.all([
    featuredTake > 0
      ? prisma.property.findMany({
          where: featuredWhere,
          orderBy,
          skip,
          take: featuredTake,
          select: cardSelect,
        })
      : Promise.resolve([]),
    regularTake > 0 && regularSkip < regularCount
      ? prisma.property.findMany({
          where: regularWhere,
          orderBy,
          skip: regularSkip,
          take: regularTake,
          select: cardSelect,
        })
      : Promise.resolve([]),
  ]);

  return {
    items: [...featuredRows, ...regularRows].map(toCardData),
    total,
    page: filters.page,
    pageSize,
    totalPages,
  };
}

// ─────────────────────────────────────────────────────────────
// Map view (/properties?view=map and GET /api/properties?view=map)
// ─────────────────────────────────────────────────────────────

/** `PropertyCardData` plus the pin, for map markers and their popups. */
export type PropertyMapItem = PropertyCardData & {
  latitude: number;
  longitude: number;
};

export type PropertyMapResult = {
  items: PropertyMapItem[];
  /** Matching listings that have a pin (may be more than `items.length`). */
  total: number;
  limit: number;
  /** True when only the first `limit` listings were returned. */
  truncated: boolean;
};

const mapSelect = { ...cardSelect, latitude: true, longitude: true } satisfies Prisma.PropertySelect;

/**
 * Approved listings matching the filters (and the visible map area, if given)
 * that have a map pin. Featured listings come first so they survive the limit.
 */
export async function searchMapProperties(
  filters: PropertyFilters,
  bounds?: MapBounds,
): Promise<PropertyMapResult> {
  const where: Prisma.PropertyWhereInput = {
    AND: [buildPropertyWhere(filters, bounds), { latitude: { not: null } }, { longitude: { not: null } }],
  };
  const limit = MAP_RESULTS_LIMIT;
  const orderBy = buildOrderBy(filters.sort);
  const featured = activeFeaturedWhere();

  // Currently-featured first (expired featuredUntil doesn't count), then the rest.
  const [total, featuredRows] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.findMany({ where: { AND: [where, featured] }, orderBy, take: limit, select: mapSelect }),
  ]);
  const regularRows =
    featuredRows.length < limit
      ? await prisma.property.findMany({
          where: { AND: [where, { NOT: featured }] },
          orderBy,
          take: limit - featuredRows.length,
          select: mapSelect,
        })
      : [];
  const rows = [...featuredRows, ...regularRows];

  const items: PropertyMapItem[] = [];
  for (const { latitude, longitude, ...card } of rows) {
    if (latitude === null || longitude === null) continue;
    items.push({ ...toCardData(card), latitude, longitude });
  }

  return { items, total, limit, truncated: total > items.length };
}

// ─────────────────────────────────────────────────────────────
// Detail page (/properties/[id])
// ─────────────────────────────────────────────────────────────

export type PropertyDetail = {
  id: string;
  title: string;
  description: string;
  purpose: Purpose;
  type: PropertyType;
  status: PropertyStatus;
  price: number;
  area: number;
  areaUnit: AreaUnit;
  bedrooms: number | null;
  bathrooms: number | null;
  city: string;
  locality: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  features: string[];
  isVerified: boolean;
  isFeatured: boolean;
  views: number;
  createdAt: Date;
  updatedAt: Date;
  images: { id: string; url: string }[];
  owner: {
    id: string;
    name: string;
    phone: string | null;
    isVerified: boolean;
    createdAt: Date;
    agencyName: string | null;
    activeListings: number;
    /** Public /agents/[id] page, or null (only agents have one). */
    profileHref: string | null;
  };
};

/**
 * Full listing for the detail page, regardless of status (the page decides who
 * may see it). Wrapped in `cache` so generateMetadata and the page share one query.
 */
export const getPropertyDetail = cache(async (id: string): Promise<PropertyDetail | null> => {
  const row = await prisma.property.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      purpose: true,
      type: true,
      status: true,
      price: true,
      area: true,
      areaUnit: true,
      bedrooms: true,
      bathrooms: true,
      city: true,
      locality: true,
      address: true,
      latitude: true,
      longitude: true,
      features: true,
      isVerified: true,
      isFeatured: true,
      featuredUntil: true,
      views: true,
      createdAt: true,
      updatedAt: true,
      images: { select: { id: true, url: true }, orderBy: { order: "asc" } },
      owner: {
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          isBlocked: true,
          isVerified: true,
          createdAt: true,
          agency: { select: { name: true } },
          _count: { select: { properties: { where: { status: "APPROVED" } } } },
        },
      },
    },
  });
  if (!row) return null;

  const { price, featuredUntil, isFeatured, owner, ...rest } = row;
  return {
    ...rest,
    price: Number(price),
    isFeatured: isFeaturedNow(isFeatured, featuredUntil),
    owner: {
      id: owner.id,
      name: owner.name,
      phone: owner.phone,
      isVerified: owner.isVerified,
      createdAt: owner.createdAt,
      agencyName: owner.agency?.name ?? null,
      activeListings: owner._count.properties,
      profileHref: owner.role === "AGENT" && !owner.isBlocked ? `/agents/${owner.id}` : null,
    },
  };
});

/**
 * Up to `limit` approved listings like this one: same city, purpose and type,
 * preferring a similar price (±40%), then topping up with any price.
 */
export async function getSimilarProperties(
  property: Pick<PropertyDetail, "id" | "city" | "purpose" | "type" | "price">,
  limit = 4,
): Promise<PropertyCardData[]> {
  const base: Prisma.PropertyWhereInput = {
    status: "APPROVED",
    id: { not: property.id },
    city: property.city,
    purpose: property.purpose,
    type: property.type,
  };

  const close = await prisma.property.findMany({
    where: {
      ...base,
      price: {
        gte: BigInt(Math.floor(property.price * 0.6)),
        lte: BigInt(Math.ceil(property.price * 1.4)),
      },
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: cardSelect,
  });
  const closeCards = featuredFirst(close.map(toCardData));

  if (closeCards.length >= limit) return closeCards;

  const more = await prisma.property.findMany({
    where: { ...base, id: { notIn: [property.id, ...close.map((p) => p.id)] } },
    orderBy: { createdAt: "desc" },
    take: limit - close.length,
    select: cardSelect,
  });

  return [...closeCards, ...more.map(toCardData)];
}

// ─────────────────────────────────────────────────────────────
// Favorites (/favorites)
// ─────────────────────────────────────────────────────────────

/**
 * The user's saved listings, most recently saved first. Listings that are no
 * longer public (sold, pending re-review, rejected) are counted but not shown.
 */
export async function getFavoriteProperties(
  userId: string,
): Promise<{ items: PropertyCardData[]; unavailable: number }> {
  const rows = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { property: { select: { ...cardSelect, status: true } } },
  });

  const items: PropertyCardData[] = [];
  let unavailable = 0;
  for (const { property } of rows) {
    const { status, ...card } = property;
    if (status === "APPROVED") items.push(toCardData(card));
    else unavailable += 1;
  }
  return { items, unavailable };
}

// ─────────────────────────────────────────────────────────────
// Compare (/compare)
// ─────────────────────────────────────────────────────────────

export type CompareProperty = {
  id: string;
  title: string;
  purpose: Purpose;
  type: PropertyType;
  price: number;
  area: number;
  areaUnit: AreaUnit;
  /** Area converted to sq. ft. so different units can be compared. */
  areaSqft: number;
  bedrooms: number | null;
  bathrooms: number | null;
  city: string;
  locality: string;
  features: string[];
  isVerified: boolean;
  createdAt: Date;
  imageUrl: string | null;
};

/** Approved listings for the given ids, returned in the same order as `ids`. */
export async function getCompareProperties(ids: string[]): Promise<CompareProperty[]> {
  if (ids.length === 0) return [];

  const rows = await prisma.property.findMany({
    where: { id: { in: ids }, status: "APPROVED" },
    select: {
      id: true,
      title: true,
      purpose: true,
      type: true,
      price: true,
      area: true,
      areaUnit: true,
      bedrooms: true,
      bathrooms: true,
      city: true,
      locality: true,
      features: true,
      isVerified: true,
      createdAt: true,
      images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
    },
  });

  const byId = new Map<string, CompareProperty>(
    rows.map(({ images, price, ...rest }) => [
      rest.id,
      {
        ...rest,
        price: Number(price),
        areaSqft: rest.area * AREA_UNIT_SQFT[rest.areaUnit],
        imageUrl: images[0]?.url ?? null,
      },
    ]),
  );

  return ids.map((id) => byId.get(id)).filter((p): p is CompareProperty => p !== undefined);
}

// ─────────────────────────────────────────────────────────────
// Public agent profile (/agents/[id])
// ─────────────────────────────────────────────────────────────

/** An agent's APPROVED listings, featured first, then newest (same card shape as search). */
export async function getAgentListings(ownerId: string): Promise<PropertyCardData[]> {
  const rows = await prisma.property.findMany({
    where: { ownerId, status: "APPROVED" },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: 60,
    select: cardSelect,
  });
  return featuredFirst(rows.map(toCardData));
}
