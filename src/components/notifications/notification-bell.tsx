"use client";

import { BellIcon, CheckCheckIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  timeAgo,
} from "@/components/notifications/notification-client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationItem } from "@/lib/queries/notifications";
import { cn } from "@/lib/utils";

const LIMIT = 8;

/**
 * Navbar bell: unread badge, latest notifications on open, mark one / all read.
 * The count comes from the server render; it's refreshed when the menu opens
 * and when the tab regains focus.
 */
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  // The /notifications page shows the same data; keep it in sync after changes made here.
  const syncPage = useCallback(() => {
    if (pathname === "/notifications") router.refresh();
  }, [pathname, router]);

  const load = useCallback(async (limit: number) => {
    const data = await fetchNotifications(limit);
    setUnread(data.unreadCount);
    if (limit > 0) setItems(data.items);
  }, []);

  useEffect(() => {
    function onFocus() {
      load(0).catch(() => undefined);
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    setLoading(true);
    load(LIMIT)
      .catch(() => toast.error("Couldn't load notifications."))
      .finally(() => setLoading(false));
  }

  async function openItem(item: NotificationItem) {
    if (!item.isRead) {
      setItems((list) => list?.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)) ?? null);
      setUnread((n) => Math.max(0, n - 1));
      markNotificationRead(item.id)
        .then((res) => {
          setUnread(res.unreadCount);
          syncPage();
        })
        .catch(() => undefined);
    }
    if (item.link) router.push(item.link);
  }

  async function markAll() {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setUnread(0);
      setItems((list) => list?.map((n) => ({ ...n, isRead: true })) ?? null);
      syncPage();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  }

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={label}>
          <BellIcon className="size-5" />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white ring-2 ring-background"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[min(92vw,22rem)] p-0">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <DropdownMenuLabel className="p-0 text-sm">Notifications</DropdownMenuLabel>
          <Button
            variant="ghost"
            size="xs"
            onClick={markAll}
            disabled={unread === 0 || markingAll}
            className="text-xs"
          >
            {markingAll ? <Loader2Icon className="animate-spin" /> : <CheckCheckIcon />}
            Mark all read
          </Button>
        </div>
        <DropdownMenuSeparator className="m-0" />

        <div className="max-h-[60vh] overflow-y-auto py-1">
          {loading && items === null ? (
            <div className="flex justify-center py-8 text-muted-foreground">
              <Loader2Icon className="size-5 animate-spin" />
            </div>
          ) : !items || items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
          ) : (
            items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => void openItem(item)}
                className="mx-1 items-start gap-2.5 px-2 py-2"
              >
                <span
                  aria-hidden
                  className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.isRead ? "bg-transparent" : "bg-primary")}
                />
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className={cn("block text-sm", !item.isRead && "font-semibold")}>
                    {item.title}
                    {!item.isRead && <span className="sr-only"> (unread)</span>}
                  </span>
                  <span className="line-clamp-2 block text-xs text-muted-foreground">{item.body}</span>
                  <span className="block text-[11px] text-muted-foreground">{timeAgo(item.createdAt)}</span>
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>

        <DropdownMenuSeparator className="m-0" />
        <DropdownMenuItem asChild className="m-1 justify-center text-sm font-medium text-primary">
          <Link href="/notifications">View all notifications</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
