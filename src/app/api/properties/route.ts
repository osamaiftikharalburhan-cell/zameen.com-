import { NextResponse } from "next/server";

import { jsonError, listingLimitError, readJson, validationError } from "@/lib/api";
import { getCurrentUser, LISTING_ROLES } from "@/lib/auth-guard";
import { getListingQuota, ListingLimitError, lockUserListings } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { parseMapBounds, parsePropertyFilters } from "@/lib/property-filters";
import { toImageRows, toPropertyColumns, validatePropertyImages } from "@/lib/property-service";
import { searchMapProperties, searchProperties } from "@/lib/queries/properties";
import { propertySchema } from "@/lib/validations/property";

/**
 * GET /api/properties — public search over APPROVED listings.
 * Accepts the same query params as the /properties page:
 *   purpose, city, locality, type, minPrice, maxPrice, beds, minArea, maxArea,
 *   areaUnit, verified, sort (newest | price_asc | price_desc), page, view (list | map)
 * plus an optional map area: north, south, east, west (all four, in degrees).
 *
 * - view=list (default): 12 per page, featured first → { items, total, page, pageSize, totalPages }
 * - view=map: every listing with a pin, up to 500 → { items (with latitude/longitude), total, limit, truncated }
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const filters = parsePropertyFilters(params);
  const bounds = parseMapBounds(params);

  if (filters.view === "map") {
    const result = await searchMapProperties(filters, bounds);
    return NextResponse.json({ ...result, filters, bounds: bounds ?? null });
  }

  const result = await searchProperties(filters, bounds);
  return NextResponse.json({ ...result, filters, bounds: bounds ?? null });
}

/**
 * POST /api/properties — create a listing (agents & admins). Always starts as PENDING.
 * Agents are limited by their active package's maxListings (or the free limit);
 * over the limit → 403 { code: "LISTING_LIMIT", upgradeUrl: "/pricing" }.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to post a property.");
  if (!LISTING_ROLES.includes(user.role)) {
    return jsonError(403, "Only agents can post properties.");
  }

  const parsed = propertySchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  const imageError = await validatePropertyImages(data.images, [user.id]);
  if (imageError) return jsonError(400, "Please fix the highlighted fields.", { images: imageError });

  try {
    const property = await prisma.$transaction(async (tx) => {
      // Admins have no limit. For agents, count + create under a per-user lock
      // so two parallel submits can't both squeeze past the limit.
      if (user.role !== "ADMIN") {
        await lockUserListings(tx, user.id);
        const quota = await getListingQuota(user.id, tx);
        if (!quota.canCreate) throw new ListingLimitError(quota);
      }

      return tx.property.create({
        data: {
          ...toPropertyColumns(data),
          // Never trust the client for these — new listings wait for admin approval.
          status: "PENDING",
          isFeatured: false,
          isVerified: false,
          ownerId: user.id,
          images: { create: toImageRows(data.images) },
        },
        select: { id: true, status: true },
      });
    });

    return NextResponse.json(property, { status: 201 });
  } catch (error) {
    if (error instanceof ListingLimitError) return listingLimitError(error.message);
    throw error;
  }
}
