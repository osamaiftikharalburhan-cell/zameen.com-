import { ArrowRightIcon, FlagIcon, HourglassIcon, HouseIcon, UsersIcon, WalletIcon } from "lucide-react";
import Link from "next/link";

import { AdminTable, AdminTableHead, EmptyRow, Td, Th } from "@/components/admin/admin-table";
import { PaymentStatusBadge } from "@/components/billing/payment-status-badge";
import { TestBadge } from "@/components/billing/test-mode-banner";
import { requirePageRole } from "@/lib/auth-guard";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { cn, formatPKR, formatPKRFull } from "@/lib/utils";

export const metadata = { title: "Overview" };

const dateFormat = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  highlight = false,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof UsersIcon;
  href?: string;
  highlight?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className={cn("size-4", highlight ? "text-amber-500" : "text-primary")} />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );
  const className = cn(
    "block rounded-xl border bg-card p-4 shadow-xs",
    highlight && "border-amber-300 dark:border-amber-500/40",
    href && "transition-colors hover:bg-muted/40",
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function monthStart(offset: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + offset, 1);
}

export default async function AdminOverviewPage() {
  await requirePageRole(["ADMIN"], "/admin");

  const thisMonth = monthStart(0);
  const lastMonth = monthStart(-1);

  const [
    usersByRole,
    blockedUsers,
    newUsersThisMonth,
    propertiesByStatus,
    openReports,
    reportedListings,
    revenueAllTime,
    revenueThisMonth,
    revenueLastMonth,
    pendingPayments,
    revenueByMethod,
    activeSubscriptions,
    recentPayments,
  ] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.count({ where: { isBlocked: true } }),
    prisma.user.count({ where: { createdAt: { gte: thisMonth } } }),
    prisma.property.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.propertyReport.count({ where: { status: "OPEN" } }),
    prisma.property.count({ where: { reports: { some: { status: "OPEN" } } } }),
    prisma.payment.aggregate({ where: { status: "COMPLETED" }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.payment.aggregate({ where: { status: "COMPLETED", createdAt: { gte: thisMonth } }, _sum: { amount: true } }),
    prisma.payment.aggregate({
      where: { status: "COMPLETED", createdAt: { gte: lastMonth, lt: thisMonth } },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({ where: { status: "PENDING" }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.payment.groupBy({
      by: ["method"],
      where: { status: "COMPLETED" },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.subscription.count({ where: { status: "ACTIVE", endDate: { gte: new Date() } } }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        amount: true,
        method: true,
        status: true,
        reference: true,
        isTest: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
    }),
  ]);

  const roleCount = (role: string) => usersByRole.find((r) => r.role === role)?._count._all ?? 0;
  const statusCount = (status: string) => propertiesByStatus.find((p) => p.status === status)?._count._all ?? 0;
  const totalUsers = usersByRole.reduce((sum, r) => sum + r._count._all, 0);
  const totalProperties = propertiesByStatus.reduce((sum, p) => sum + p._count._all, 0);
  const pending = statusCount("PENDING");

  const allTime = revenueAllTime._sum.amount ?? 0;
  const month = revenueThisMonth._sum.amount ?? 0;
  const previous = revenueLastMonth._sum.amount ?? 0;
  const change = previous > 0 ? Math.round(((month - previous) / previous) * 100) : null;
  const methods = [...revenueByMethod].sort((a, b) => (b._sum.amount ?? 0) - (a._sum.amount ?? 0));

  return (
    <div className="space-y-8">
      <section aria-labelledby="stats-heading" className="space-y-3">
        <h2 id="stats-heading" className="sr-only">
          Key numbers
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Users"
            value={totalUsers.toLocaleString("en-PK")}
            hint={`${roleCount("AGENT")} agents · ${roleCount("BUYER")} buyers · ${newUsersThisMonth} new this month${blockedUsers > 0 ? ` · ${blockedUsers} blocked` : ""}`}
            icon={UsersIcon}
            href="/admin/users"
          />
          <StatCard
            label="Properties"
            value={totalProperties.toLocaleString("en-PK")}
            hint={`${statusCount("APPROVED")} live · ${statusCount("REJECTED")} rejected · ${statusCount("SOLD")} sold`}
            icon={HouseIcon}
            href="/admin/properties?status=ALL"
          />
          <StatCard
            label="Pending review"
            value={pending.toLocaleString("en-PK")}
            hint={pending > 0 ? "Listings waiting for approval" : "Queue is empty"}
            icon={HourglassIcon}
            href="/admin/properties"
            highlight={pending > 0}
          />
          <StatCard
            label="Open reports"
            value={openReports.toLocaleString("en-PK")}
            hint={`On ${reportedListings} ${reportedListings === 1 ? "listing" : "listings"}`}
            icon={FlagIcon}
            href="/admin/reports"
            highlight={openReports > 0}
          />
        </div>
      </section>

      <section aria-labelledby="revenue-heading" className="space-y-3">
        <h2 id="revenue-heading" className="text-lg font-semibold">
          Revenue
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="All-time revenue"
            value={formatPKR(allTime)}
            hint={`${formatPKRFull(allTime)} · ${revenueAllTime._count._all} completed payments`}
            icon={WalletIcon}
          />
          <StatCard
            label="This month"
            value={formatPKR(month)}
            hint={
              change === null
                ? `Last month: ${formatPKR(previous)}`
                : `${change >= 0 ? "+" : ""}${change}% vs last month (${formatPKR(previous)})`
            }
            icon={WalletIcon}
          />
          <StatCard
            label="Pending payments"
            value={formatPKR(pendingPayments._sum.amount ?? 0)}
            hint={`${pendingPayments._count._all} awaiting confirmation`}
            icon={HourglassIcon}
          />
          <StatCard label="Active subscriptions" value={activeSubscriptions.toLocaleString("en-PK")} icon={UsersIcon} />
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">Recent payments</h3>
            <AdminTable minWidth={560}>
              <AdminTableHead>
                <Th>User</Th>
                <Th>Amount</Th>
                <Th>Method</Th>
                <Th>Status</Th>
                <Th>Date</Th>
              </AdminTableHead>
              <tbody className="divide-y">
                {recentPayments.length === 0 ? (
                  <EmptyRow colSpan={5}>No payments yet.</EmptyRow>
                ) : (
                  recentPayments.map((payment) => (
                    <tr key={payment.id}>
                      <Td>
                        <p className="font-medium">{payment.user.name}</p>
                        <p className="text-xs text-muted-foreground">{payment.user.email}</p>
                      </Td>
                      <Td className="font-semibold whitespace-nowrap">{formatPKRFull(payment.amount)}</Td>
                      <Td className="whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          {PAYMENT_METHOD_LABELS[payment.method]}
                          {payment.isTest && <TestBadge />}
                        </span>
                      </Td>
                      <Td>
                        <PaymentStatusBadge status={payment.status} />
                      </Td>
                      <Td className="whitespace-nowrap text-muted-foreground">{dateFormat.format(payment.createdAt)}</Td>
                    </tr>
                  ))
                )}
              </tbody>
            </AdminTable>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">Revenue by payment method</h3>
            <div className="space-y-3 rounded-xl border bg-card p-4">
              {methods.length === 0 ? (
                <p className="text-sm text-muted-foreground">No completed payments yet.</p>
              ) : (
                methods.map((row) => {
                  const amount = row._sum.amount ?? 0;
                  const share = allTime > 0 ? Math.round((amount / allTime) * 100) : 0;
                  return (
                    <div key={row.method} className="space-y-1">
                      <div className="flex justify-between gap-2 text-sm">
                        <span>{PAYMENT_METHOD_LABELS[row.method]}</span>
                        <span className="font-medium">{formatPKR(amount)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {share}% · {row._count._all} {row._count._all === 1 ? "payment" : "payments"}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {pending > 0 && (
        <Link
          href="/admin/properties"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <span>
            {pending} {pending === 1 ? "listing is" : "listings are"} waiting for review.
          </span>
          <span className="flex items-center gap-1 font-medium">
            Review now <ArrowRightIcon className="size-4" />
          </span>
        </Link>
      )}
    </div>
  );
}
