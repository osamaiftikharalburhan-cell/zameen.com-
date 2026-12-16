import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

/** POST /api/notifications/read-all — mark all of the signed-in user's notifications as read. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to manage your notifications.");

  const { count } = await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });
  return NextResponse.json({ ok: true, updated: count, unreadCount: 0 });
}
