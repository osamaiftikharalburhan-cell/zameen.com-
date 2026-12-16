import "server-only";

import type { Prisma } from "@prisma/client";

import {
  deleteCloudinaryImages,
  isOwnedCloudinaryImage,
  verifyUploadedImages,
} from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import type { PropertyImageInput, PropertyInput } from "@/lib/validations/property";

/** Maps validated form input to Prisma columns (images handled separately). */
export function toPropertyColumns(
  data: PropertyInput,
): Omit<Prisma.PropertyUncheckedCreateInput, "ownerId" | "images"> {
  const hasRooms = data.type !== "PLOT";
  return {
    purpose: data.purpose,
    type: data.type,
    title: data.title,
    description: data.description,
    price: BigInt(data.price),
    city: data.city,
    locality: data.locality,
    address: data.address ? data.address : null,
    latitude: data.latitude,
    longitude: data.longitude,
    area: data.area,
    areaUnit: data.areaUnit,
    bedrooms: hasRooms ? data.bedrooms : null,
    bathrooms: hasRooms ? data.bathrooms : null,
    features: [...new Set(data.features)],
  };
}

export function toImageRows(images: PropertyImageInput[]): { url: string; publicId: string | null; order: number }[] {
  return images.map((image, order) => ({ url: image.url, publicId: image.publicId, order }));
}

/**
 * Every submitted image must either already belong to this property, or be a
 * fresh upload in our Cloudinary account from one of `uploaderIds`' folders.
 * This stops users from attaching arbitrary URLs or another user's images.
 */
export function findInvalidImage(
  images: PropertyImageInput[],
  uploaderIds: string[],
  existing: PropertyImageInput[] = [],
): PropertyImageInput | undefined {
  return images.find((image) => {
    const alreadyAttached = existing.some(
      (e) => e.url === image.url && e.publicId === image.publicId,
    );
    return !alreadyAttached && !isOwnedCloudinaryImage(image.url, image.publicId, uploaderIds);
  });
}

/**
 * Full image check for a create / update. Returns an error message for the
 * "images" field, or null when every image is acceptable:
 *  - no duplicates,
 *  - each image already belongs to the listing or is our own upload (see findInvalidImage),
 *  - new uploads really exist in Cloudinary with an allowed format and size.
 */
export async function validatePropertyImages(
  images: PropertyImageInput[],
  uploaderIds: string[],
  existing: PropertyImageInput[] = [],
): Promise<string | null> {
  if (new Set(images.map((image) => image.url)).size !== images.length) {
    return "The same photo was added twice. Please remove the duplicate.";
  }
  if (findInvalidImage(images, uploaderIds, existing)) {
    return "One or more photos weren't uploaded through this site. Please upload them again.";
  }

  const existingUrls = new Set(existing.map((image) => image.url));
  const newPublicIds = images
    .filter((image) => !existingUrls.has(image.url))
    .map((image) => image.publicId)
    .filter((id): id is string => id !== null);

  const check = await verifyUploadedImages(newPublicIds);
  return check.ok ? null : check.reason;
}

/**
 * Deletes Cloudinary assets that are no longer used by any listing.
 * Only touches images inside our own upload folders (never seed/external URLs).
 */
export async function cleanupUnusedImages(
  images: PropertyImageInput[],
  folderOwnerIds: string[],
): Promise<void> {
  const candidates = images
    .filter((image) => isOwnedCloudinaryImage(image.url, image.publicId, folderOwnerIds))
    .map((image) => image.publicId)
    .filter((id): id is string => id !== null);

  if (candidates.length === 0) return;

  const stillUsed = await prisma.propertyImage.findMany({
    where: { publicId: { in: candidates } },
    select: { publicId: true },
  });
  const used = new Set(stillUsed.map((row) => row.publicId));

  await deleteCloudinaryImages(candidates.filter((id) => !used.has(id)));
}
