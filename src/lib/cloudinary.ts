import "server-only";

import { v2 as cloudinary } from "cloudinary";

import { MAX_IMAGE_BYTES } from "@/lib/cloudinary-upload";

/**
 * Cloudinary helpers (server only — they use the API secret).
 *
 * Uploads go straight from the browser to Cloudinary using a short-lived
 * signature from /api/uploads/signature, so image bytes never pass through
 * our server. Each user uploads into their own folder, which lets the API
 * verify that a submitted image really belongs to that user.
 */

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

const ROOT_FOLDER = "realestate/properties";
export const ALLOWED_IMAGE_FORMATS = "jpg,jpeg,png,webp";
const ALLOWED_FORMAT_LIST = ALLOWED_IMAGE_FORMATS.split(",");
/** Larger images are rejected; phone cameras top out around 8000 px. */
const MAX_IMAGE_DIMENSION = 12_000;
/** Random ids Cloudinary generates for signed uploads (no use_filename). */
const ASSET_NAME_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(cloudName && apiKey && apiSecret);
}

export function userUploadFolder(userId: string): string {
  return `${ROOT_FOLDER}/${userId}`;
}

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
};

export function signImageUpload(userId: string): UploadSignature {
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured");
  }
  const timestamp = Math.round(Date.now() / 1000);
  const folder = userUploadFolder(userId);
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder, allowed_formats: ALLOWED_IMAGE_FORMATS },
    apiSecret,
  );
  return { cloudName, apiKey, timestamp, signature, folder, allowedFormats: ALLOWED_IMAGE_FORMATS };
}

/**
 * True when `url` + `publicId` point at an image in our Cloudinary account,
 * inside one of the allowed user folders. The URL must be the plain delivery URL
 * Cloudinary returned for the upload: no transformations, no query string, and an
 * allowed image extension.
 */
export function isOwnedCloudinaryImage(
  url: string,
  publicId: string | null,
  allowedUserIds: string[],
): boolean {
  if (!cloudName || !publicId) return false;

  const inAllowedFolder = allowedUserIds.some((id) => {
    const prefix = `${userUploadFolder(id)}/`;
    return publicId.startsWith(prefix) && ASSET_NAME_PATTERN.test(publicId.slice(prefix.length));
  });
  if (!inAllowedFolder) return false;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return false;
  if (parsed.search || parsed.hash || parsed.username || parsed.password || parsed.port) return false;

  const exactPath = new RegExp(
    `^/${escapeRegExp(cloudName)}/image/upload/(?:v\\d+/)?${escapeRegExp(publicId)}\\.(?:${ALLOWED_FORMAT_LIST.join("|")})$`,
  );
  return exactPath.test(parsed.pathname);
}

export type ImageCheck = { ok: true } | { ok: false; reason: string };

type CloudinaryResource = { format?: string; bytes?: number; width?: number; height?: number };

function errorHttpCode(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const nested = (error as { error?: { http_code?: unknown } }).error?.http_code;
  const direct = (error as { http_code?: unknown }).http_code;
  const code = typeof nested === "number" ? nested : direct;
  return typeof code === "number" ? code : undefined;
}

/**
 * Asks Cloudinary (Admin API) what was actually stored for each new upload, so a
 * client can't claim an image that doesn't exist or slip in a huge file / wrong format.
 *
 * Fails closed when an asset is missing or out of bounds. If the Admin API itself is
 * unavailable (rate limit, network), the URL checks above still apply and the save
 * goes through, with the problem logged.
 */
export async function verifyUploadedImages(publicIds: string[]): Promise<ImageCheck> {
  if (publicIds.length === 0 || !isCloudinaryConfigured()) return { ok: true };

  const results = await Promise.all(
    [...new Set(publicIds)].map(async (publicId): Promise<ImageCheck> => {
      try {
        const resource = (await cloudinary.api.resource(publicId, {
          resource_type: "image",
          type: "upload",
        })) as CloudinaryResource;

        if (!resource.format || !ALLOWED_FORMAT_LIST.includes(resource.format.toLowerCase())) {
          return { ok: false, reason: "Only JPG, PNG or WebP photos are allowed." };
        }
        if (typeof resource.bytes === "number" && resource.bytes > MAX_IMAGE_BYTES) {
          return { ok: false, reason: "Each photo must be smaller than 10 MB." };
        }
        if ((resource.width ?? 0) > MAX_IMAGE_DIMENSION || (resource.height ?? 0) > MAX_IMAGE_DIMENSION) {
          return { ok: false, reason: `Photos can be at most ${MAX_IMAGE_DIMENSION} pixels wide or tall.` };
        }
        return { ok: true };
      } catch (error) {
        if (errorHttpCode(error) === 404) {
          return { ok: false, reason: "One or more photos couldn't be found. Please upload them again." };
        }
        console.error(`[cloudinary] Could not verify ${publicId}:`, error);
        return { ok: true };
      }
    }),
  );

  return results.find((r) => !r.ok) ?? { ok: true };
}

/** Best-effort delete; failures are logged, never thrown. */
export async function deleteCloudinaryImages(publicIds: string[]): Promise<void> {
  if (!isCloudinaryConfigured() || publicIds.length === 0) return;

  const results = await Promise.allSettled(
    publicIds.map((id) => cloudinary.uploader.destroy(id, { invalidate: true })),
  );
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      console.error(`[cloudinary] Failed to delete ${publicIds[i]}:`, result.reason);
    }
  });
}
