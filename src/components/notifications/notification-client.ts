// Browser-side calls to the /api/notifications routes, shared by the bell and the /notifications page.
import type { NotificationItem } from "@/lib/queries/notifications";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Couldn't update your notifications. Please try again.");
  }
  return (await res.json()) as T;
}

export function fetchNotifications(limit: number) {
  return request<{ items: NotificationItem[]; unreadCount: number }>(`/api/notifications?limit=${limit}`, {
    cache: "no-store",
  });
}

export function markNotificationRead(id: string, isRead = true) {
  return request<{ ok: true; unreadCount: number }>(`/api/notifications/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isRead }),
  });
}

export function markAllNotificationsRead() {
  return request<{ ok: true; unreadCount: number }>("/api/notifications/read-all", { method: "POST" });
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const absolute = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "just now", "5 minutes ago", "yesterday", then a date after a week. */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 45) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86_400) return relative.format(Math.round(seconds / 86_400), "day");
  return absolute.format(new Date(iso));
}
