import "server-only";

import { NextResponse } from "next/server";
import type { z } from "zod";

/** Shape of every error body returned by our API routes. */
export type ApiErrorBody = {
  error: string;
  fieldErrors?: Record<string, string>;
  /** Machine-readable reason, e.g. LISTING_LIMIT (the client then links to `upgradeUrl`). */
  code?: "LISTING_LIMIT";
  upgradeUrl?: string;
};

/** 403 when an agent has used every listing their plan (or the free tier) allows. */
export function listingLimitError(message: string): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: message, code: "LISTING_LIMIT", upgradeUrl: "/pricing" }, { status: 403 });
}

export function jsonError(
  status: number,
  error: string,
  fieldErrors?: Record<string, string>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error, ...(fieldErrors ? { fieldErrors } : {}) }, { status });
}

/** 429 with Retry-After / X-RateLimit-* headers. */
export function tooManyRequests(
  message: string,
  headers: Record<string, string>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: message }, { status: 429, headers });
}

/** 400 response with the first message per top-level field. */
export function validationError(error: z.ZodError): NextResponse<ApiErrorBody> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in fieldErrors)) {
      fieldErrors[key] = issue.message;
    }
  }
  return jsonError(400, "Please fix the highlighted fields.", fieldErrors);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
