import { NextResponse } from "next/server";

import { jsonError, tooManyRequests } from "@/lib/api";
import { getCurrentUser, LISTING_ROLES } from "@/lib/auth-guard";
import { isCloudinaryConfigured, signImageUpload } from "@/lib/cloudinary";
import { rateLimit, rateLimitHeaders, retryAfterText } from "@/lib/rate-limit";

/**
 * POST /api/uploads/signature — returns a short-lived Cloudinary signature so
 * the browser can upload images directly into the user's own folder.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to upload images.");
  if (!LISTING_ROLES.includes(user.role)) {
    return jsonError(403, "Only agents can upload property images.");
  }

  const limit = await rateLimit("uploadSignature", user.id);
  if (!limit.success) {
    return tooManyRequests(`Too many uploads in a short time. ${retryAfterText(limit.retryAfter)}`, rateLimitHeaders(limit));
  }

  if (!isCloudinaryConfigured()) {
    return jsonError(503, "Image uploads are not configured on the server yet.");
  }

  return NextResponse.json(signImageUpload(user.id));
}
