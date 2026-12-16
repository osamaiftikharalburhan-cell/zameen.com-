import type { PropertyStatus } from "@prisma/client";
import { NextResponse } from "next/server";

import { jsonError, listingLimitError, readJson, validationError } from "@/lib/api";
import { canManageProperty, getCurrentUser, LISTING_ROLES } from "@/lib/auth-guard";
import { getListingQuota, ListingLimitError, lockUserListings } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import {
  cleanupUnusedImages,
  toImageRows,
  toPropertyColumns,
  validatePropertyImages,
} from "@/lib/property-service";
import { propertySchema } from "@/lib/validations/property";

type RouteContext = { params: Promise<{ id: string }> };

async function loadProperty(id: string) {
  return prisma.property.findUnique({
    where: { id },
    select: {
      id: true,
      ownerId: true,
      status: true,
      images: { select: { url: true, publicId: true } },
    },
  });
}

/** PUT /api/properties/[id] — update a listing (owner or admin only). */
export async function PUT(request: Request, { params }: RouteContext) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to edit this property.");
  // A demoted agent (now BUYER) keeps ownership rows but loses listing management,
  // the same as the /dashboard pages.
  if (!LISTING_ROLES.includes(user.role)) {
    return jsonError(403, "Only agents can edit properties.");
  }

  const property = await loadProperty(id);
  if (!property) return jsonError(404, "Property not found.");
  if (!canManageProperty(user, property.ownerId)) {
    return jsonError(403, "You can only edit your own properties.");
  }

  const parsed = propertySchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  // New uploads may come from the owner's or the editing admin's folder.
  const imageError = await validatePropertyImages(data.images, [property.ownerId, user.id], property.images);
  if (imageError) return jsonError(400, "Please fix the highlighted fields.", { images: imageError });

  // When an owner edits, the listing goes back to the admin for review.
  // Admin edits keep the current status.
  const status = user.role === "ADMIN" ? property.status : "PENDING";

  let updated: { id: string; status: PropertyStatus };
  try {
    updated = await prisma.$transaction(async (tx) => {
      // Sold listings don't use up the limit; editing one puts it back in review,
      // so that re-listing is checked against the owner's limit like a new listing.
      if (user.role !== "ADMIN" && property.status === "SOLD") {
        await lockUserListings(tx, property.ownerId);
        const quota = await getListingQuota(property.ownerId, tx);
        if (!quota.canCreate) throw new ListingLimitError(quota);
      }

      await tx.propertyImage.deleteMany({ where: { propertyId: id } });
      return tx.property.update({
        where: { id },
        data: {
          ...toPropertyColumns(data),
          status,
          images: { create: toImageRows(data.images) },
        },
        select: { id: true, status: true },
      });
    });
  } catch (error) {
    if (error instanceof ListingLimitError) return listingLimitError(error.message);
    throw error;
  }

  const keptUrls = new Set(data.images.map((image) => image.url));
  const removed = property.images.filter((image) => !keptUrls.has(image.url));
  await cleanupUnusedImages(removed, [property.ownerId, user.id]);

  return NextResponse.json(updated);
}

/** DELETE /api/properties/[id] — delete a listing (owner or admin only). */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to delete this property.");
  if (!LISTING_ROLES.includes(user.role)) {
    return jsonError(403, "Only agents can delete properties.");
  }

  const property = await loadProperty(id);
  if (!property) return jsonError(404, "Property not found.");
  if (!canManageProperty(user, property.ownerId)) {
    return jsonError(403, "You can only delete your own properties.");
  }

  // Images, favorites and inquiries are removed by onDelete: Cascade.
  await prisma.property.delete({ where: { id } });
  await cleanupUnusedImages(property.images, [property.ownerId]);

  return new NextResponse(null, { status: 204 });
}
