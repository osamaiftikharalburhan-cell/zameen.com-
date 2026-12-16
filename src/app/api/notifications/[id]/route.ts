import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonError, readJson, validationError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const bodySchema = z.object({ isRead: z.boolean() });

/** PATCH /api/notifications/[id] — mark one of your own notifications read / unread. */
export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to manage your notifications.");

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);

  // userId in the where clause: someone else's notification id matches nothing.
  const { count } = await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { isRead: parsed.data.isRead },
  });
  if (count === 0) return jsonError(404, "Notification not found.");

  const unreadCount = await prisma.notification.count({ where: { userId: user.id, isRead: false } });
  return NextResponse.json({ ok: true, unreadCount });
}
