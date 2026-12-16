import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { getNotifications, getUnreadCount } from "@/lib/queries/notifications";

/**
 * GET /api/notifications?limit=10 — the signed-in user's latest notifications
 * plus their unread count. `limit=0` returns just the count (used to refresh the bell).
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to see your notifications.");

  const raw = Number(new URL(request.url).searchParams.get("limit") ?? 10);
  const limit = Number.isInteger(raw) ? Math.min(Math.max(raw, 0), 50) : 10;

  const [items, unreadCount] = await Promise.all([
    limit > 0 ? getNotifications(user.id, { take: limit }) : Promise.resolve([]),
    getUnreadCount(user.id),
  ]);
  return NextResponse.json({ items, unreadCount });
}
