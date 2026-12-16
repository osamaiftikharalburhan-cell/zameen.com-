import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ propertyId: string }> };

/** PUT /api/favorites/[propertyId] — save a listing (idempotent). */
export async function PUT(_request: Request, { params }: RouteContext) {
  const { propertyId } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to save favorites.");

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { status: true },
  });
  if (!property || property.status !== "APPROVED") {
    return jsonError(404, "This listing is no longer available.");
  }

  await prisma.favorite.upsert({
    where: { userId_propertyId: { userId: user.id, propertyId } },
    create: { userId: user.id, propertyId },
    update: {},
    select: { propertyId: true },
  });

  return NextResponse.json({ favorited: true });
}

/** DELETE /api/favorites/[propertyId] — remove a saved listing (idempotent). */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const { propertyId } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to manage favorites.");

  // deleteMany doesn't throw when the favorite is already gone.
  await prisma.favorite.deleteMany({ where: { userId: user.id, propertyId } });

  return NextResponse.json({ favorited: false });
}
