import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { jsonError, readJson, tooManyRequests, validationError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimitAll, rateLimitHeaders, retryAfterText } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validations/report";

type RouteContext = { params: Promise<{ id: string }> };

/** POST /api/properties/[id]/reports — flag a listing for admin review (one report per user). */
export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to report this listing.");

  const limit = await rateLimitAll([
    ["reportUser", user.id],
    ["reportIp", getClientIp(request.headers)],
  ]);
  if (!limit.success) {
    return tooManyRequests(
      `You've sent a lot of reports recently. ${retryAfterText(limit.retryAfter)}`,
      rateLimitHeaders(limit),
    );
  }

  const parsed = reportSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const { reason, details } = parsed.data;

  const property = await prisma.property.findUnique({
    where: { id },
    select: { status: true, ownerId: true },
  });
  if (!property || property.status !== "APPROVED") {
    return jsonError(404, "This listing is no longer available.");
  }
  if (property.ownerId === user.id) {
    return jsonError(400, "You can't report your own listing.");
  }

  try {
    const report = await prisma.propertyReport.create({
      data: { propertyId: id, reporterId: user.id, reason, details: details || null },
      select: { id: true },
    });
    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError(409, "You've already reported this listing. Our team will review it.");
    }
    throw error;
  }
}
