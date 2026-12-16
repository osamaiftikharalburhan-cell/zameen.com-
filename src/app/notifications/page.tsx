import { BellIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterTabs, readPage, readParam, SimplePagination } from "@/components/admin/admin-table";
import { MarkAllReadButton, MarkReadButton } from "@/components/notifications/notification-list-actions";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getNotifications, getUnreadCount } from "@/lib/queries/notifications";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 30;

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function href(unreadOnly: boolean, page = 1): string {
  const search = new URLSearchParams();
  if (unreadOnly) search.set("filter", "unread");
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `/notifications?${query}` : "/notifications";
}

export default async function NotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  // Any role (buyer, agent, admin); always the signed-in user's own notifications.
  const user = await requirePageRole(["BUYER", "AGENT", "ADMIN"], "/notifications");

  const params = await searchParams;
  const unreadOnly = readParam(params.filter) === "unread";
  const page = readPage(params.page);

  const [items, unread, total] = await Promise.all([
    getNotifications(user.id, { take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, unreadOnly }),
    getUnreadCount(user.id),
    prisma.notification.count({ where: { userId: user.id, ...(unreadOnly ? { isRead: false } : {}) } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            {unread > 0 ? `${unread} unread` : "You're all caught up."}
          </p>
        </div>
        <MarkAllReadButton disabled={unread === 0} />
      </div>

      <div className="mb-4">
        <FilterTabs
          options={[
            { href: href(false), label: "All", active: !unreadOnly },
            { href: href(true), label: "Unread", active: unreadOnly, count: unread },
          ]}
        />
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-16 text-center">
          <BellIcon className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">
            {unreadOnly ? "No unread notifications." : "No notifications yet. Updates about your listings and inquiries will appear here."}
          </p>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {items.map((item) => (
            <li key={item.id} className={cn("flex items-start gap-3 p-4", !item.isRead && "bg-accent/40")}>
              <span
                aria-hidden
                className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.isRead ? "bg-transparent" : "bg-primary")}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className={cn("text-sm", !item.isRead && "font-semibold")}>
                  {item.link ? (
                    <Link href={item.link} className="hover:text-primary hover:underline">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                  {!item.isRead && <span className="sr-only"> (unread)</span>}
                </p>
                <p className="text-sm whitespace-pre-line text-muted-foreground">{item.body}</p>
                <p className="text-xs text-muted-foreground">{dateFormat.format(new Date(item.createdAt))}</p>
              </div>
              {!item.isRead && <MarkReadButton id={item.id} title={item.title} />}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <SimplePagination page={page} totalPages={totalPages} hrefFor={(n) => href(unreadOnly, n)} />
      </div>
    </div>
  );
}
