import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

/** GET /api/favorites — ids of the signed-in user's favorite properties (newest first). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to see your favorites.");

  const rows = await prisma.favorite.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { propertyId: true },
  });

  return NextResponse.json({ ids: rows.map((r) => r.propertyId) });
}
