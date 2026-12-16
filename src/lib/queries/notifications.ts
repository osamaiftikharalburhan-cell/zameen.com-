import "server-only";

import { prisma } from "@/lib/prisma";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  /** ISO string so it can cross the server → client boundary and JSON responses. */
  createdAt: string;
};

const select = { id: true, title: true, body: true, link: true, isRead: true, createdAt: true } as const;

/** Only same-site paths are followed when a notification is clicked. */
function safeLink(link: string | null): string | null {
  return link && link.startsWith("/") && !link.startsWith("//") ? link : null;
}

export async function getNotifications(
  userId: string,
  options: { take: number; skip?: number; unreadOnly?: boolean },
): Promise<NotificationItem[]> {
  const rows = await prisma.notification.findMany({
    where: { userId, ...(options.unreadOnly ? { isRead: false } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: options.take,
    skip: options.skip ?? 0,
    select,
  });
  return rows.map((row) => ({ ...row, link: safeLink(row.link), createdAt: row.createdAt.toISOString() }));
}

export function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } });
}
