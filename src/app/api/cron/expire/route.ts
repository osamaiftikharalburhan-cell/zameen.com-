import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { runExpiry } from "@/lib/billing";

export const dynamic = "force-dynamic";

/** Constant-time check of `Authorization: Bearer <CRON_SECRET>`. */
function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * GET or POST /api/cron/expire
 * Header: Authorization: Bearer <CRON_SECRET>   (Vercel Cron sends this automatically)
 *
 * Marks ended subscriptions EXPIRED, un-features listings whose featuredUntil has
 * passed, and fails PENDING payments that were never confirmed. Safe to run as often
 * as you like (e.g. hourly); each run only touches rows that are due.
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) {
    console.error("[cron] CRON_SECRET is missing or shorter than 16 characters");
    return jsonError(503, "Cron is not configured.");
  }
  if (!isAuthorized(request, secret)) return jsonError(401, "Unauthorized.");

  const ranAt = new Date();
  try {
    const result = await runExpiry(ranAt);
    return NextResponse.json({ ok: true, ranAt: ranAt.toISOString(), ...result });
  } catch (error) {
    console.error("[cron] expire", error);
    return jsonError(500, "Expiry job failed. Check the server logs.");
  }
}

export const GET = handle;
export const POST = handle;
