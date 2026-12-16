import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/auth";
import { pakistanDayAsDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Viewed listing ids live in one small cookie (newest first, capped), so a
 * visitor refreshing the page or coming back the same day isn't counted again.
 */
const COOKIE_NAME = "viewed_properties";
const MAX_TRACKED = 50;
const DEDUPE_WINDOW_SECONDS = 60 * 60 * 24;
const ID_PATTERN = /^[a-z0-9]{1,40}$/i;

function readViewed(header: string | undefined): string[] {
  if (!header) return [];
  return header.split(".").filter((id) => ID_PATTERN.test(id));
}

/** POST /api/properties/[id]/view — count one view per visitor per day. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!ID_PATTERN.test(id)) return NextResponse.json({ counted: false }, { status: 404 });

  const viewed = readViewed(request.cookies.get(COOKIE_NAME)?.value);

  if (viewed.includes(id)) return NextResponse.json({ counted: false });

  // Clearing cookies in a loop shouldn't be an easy way to inflate a listing's views.
  const limit = await rateLimit("propertyView", getClientIp(request.headers));
  if (!limit.success) return NextResponse.json({ counted: false });

  const property = await prisma.property.findUnique({
    where: { id },
    select: { ownerId: true, status: true },
  });
  if (!property || property.status !== "APPROVED") {
    return NextResponse.json({ counted: false }, { status: 404 });
  }

  // Agents looking at their own listing don't inflate its views.
  const session = await auth();
  if (session?.user?.id === property.ownerId) return NextResponse.json({ counted: false });

  // All-time total on the listing, plus a per-day row for the agent dashboard chart.
  const day = pakistanDayAsDate(new Date());
  await prisma.$transaction([
    prisma.property.update({
      where: { id },
      data: { views: { increment: 1 } },
      select: { id: true },
    }),
    prisma.propertyViewDaily.upsert({
      where: { propertyId_day: { propertyId: id, day } },
      create: { propertyId: id, day, count: 1 },
      update: { count: { increment: 1 } },
      select: { propertyId: true },
    }),
  ]);

  const response = NextResponse.json({ counted: true });
  response.cookies.set(COOKIE_NAME, [id, ...viewed].slice(0, MAX_TRACKED).join("."), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEDUPE_WINDOW_SECONDS,
  });
  return response;
}
