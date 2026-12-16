import { NextResponse } from "next/server";

import { jsonError, readJson, tooManyRequests, validationError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimitAll, rateLimitHeaders, retryAfterText } from "@/lib/rate-limit";
import { formatPKR } from "@/lib/utils";
import { normalizePakistaniPhone } from "@/lib/validations/auth";
import { formatVisitDate, inquirySchema, visitDateToDate } from "@/lib/validations/inquiry";

type RouteContext = { params: Promise<{ id: string }> };

/** A buyer can't send another inquiry for the same listing within this window. */
const RESEND_COOLDOWN_MS = 10 * 60 * 1000;

/**
 * POST /api/properties/[id]/inquiries — a logged-in user contacts the listing's agent.
 * Saves an Inquiry and sends the agent a Notification.
 */
export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to contact the agent.");

  // Overall limit across all listings (the per-listing cooldown is checked below).
  const limit = await rateLimitAll([
    ["inquiryUser", user.id],
    ["inquiryIp", getClientIp(request.headers)],
  ]);
  if (!limit.success) {
    return tooManyRequests(
      `You've sent a lot of inquiries recently. ${retryAfterText(limit.retryAfter)}`,
      rateLimitHeaders(limit),
    );
  }

  const parsed = inquirySchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const { message, visitDate } = parsed.data;
  const phone = normalizePakistaniPhone(parsed.data.phone);

  const property = await prisma.property.findUnique({
    where: { id },
    select: { id: true, title: true, status: true, ownerId: true, price: true },
  });
  if (!property || property.status !== "APPROVED") {
    return jsonError(404, "This listing is no longer available.");
  }
  if (property.ownerId === user.id) {
    return jsonError(400, "You can't send an inquiry for your own listing.");
  }

  const recent = await prisma.inquiry.findFirst({
    where: {
      propertyId: id,
      buyerId: user.id,
      createdAt: { gte: new Date(Date.now() - RESEND_COOLDOWN_MS) },
    },
    select: { id: true },
  });
  if (recent) {
    return jsonError(
      429,
      "You've just contacted the agent about this property. Please wait a few minutes before sending another message.",
    );
  }

  const visit = visitDate ? visitDateToDate(visitDate) : null;
  const preview = message.length > 140 ? `${message.slice(0, 137)}…` : message;
  const body = [
    `${user.name} (${phone}) asked about "${property.title}" (${formatPKR(Number(property.price))}).`,
    visit ? `Preferred visit: ${formatVisitDate(visit)}.` : null,
    `Message: ${preview}`,
  ]
    .filter(Boolean)
    .join(" ");

  const inquiry = await prisma.$transaction(async (tx) => {
    const created = await tx.inquiry.create({
      data: { propertyId: id, buyerId: user.id, message, phone, visitDate: visit },
      select: { id: true },
    });
    await tx.notification.create({
      data: {
        userId: property.ownerId,
        title: visit ? "New visit request" : "New inquiry",
        body,
        link: "/dashboard/leads",
      },
    });
    return created;
  });

  return NextResponse.json(inquiry, { status: 201 });
}
