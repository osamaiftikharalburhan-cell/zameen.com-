import { CreditCardIcon, ReceiptIcon, RocketIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PaymentStatusBadge } from "@/components/billing/payment-status-badge";
import { TestBadge, TestModeBanner } from "@/components/billing/test-mode-banner";
import { Button } from "@/components/ui/button";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { formatBillingDate, getBillingSummary } from "@/lib/billing";
import { BOOST_DAYS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { getPaymentProviderInfo } from "@/lib/payments";
import { cn, formatPKRFull } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Billing",
};

const dateTimeFormat = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});

const DAY_MS = 24 * 60 * 60 * 1000;

function UsageMeter({ label, used, total, hint }: { label: string; used: number; total: number; hint?: string }) {
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 100;
  const full = used >= total;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className={cn("tabular-nums", full ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {used.toLocaleString("en-PK")} / {total.toLocaleString("en-PK")}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(used, total)}
      >
        <div className={cn("h-full rounded-full", full ? "bg-destructive" : "bg-primary")} style={{ width: `${percent}%` }} />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default async function BillingPage() {
  const user = await requirePageRole(LISTING_ROLES, "/dashboard/billing");
  const { plan, quota, featuredNow, payments } = await getBillingSummary(user.id);
  const provider = getPaymentProviderInfo();
  const isAdmin = user.role === "ADMIN";
  const daysLeft = plan ? Math.max(0, Math.ceil((plan.endDate.getTime() - Date.now()) / DAY_MS)) : 0;
  const hasTestPayments = payments.some((p) => p.isTest);

  return (
    <div className="space-y-6">
      {(provider?.isTestMode || hasTestPayments) && <TestModeBanner compact />}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <CreditCardIcon className="size-4 text-primary" />
              Current plan
            </h2>
            {!isAdmin && (
              <Button asChild size="sm" variant={plan ? "outline" : "default"}>
                <Link href="/pricing">{plan ? "Renew or change" : "Upgrade"}</Link>
              </Button>
            )}
          </div>

          {isAdmin ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Admin accounts have no listing limit and don&apos;t need a plan.
            </p>
          ) : plan ? (
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Package</dt>
                <dd className="text-lg font-semibold">{plan.packageName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-medium text-primary">Active</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Started</dt>
                <dd>{formatBillingDate(plan.startDate)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Expires</dt>
                <dd>
                  {formatBillingDate(plan.endDate)}
                  <span className={cn("block text-xs", daysLeft <= 5 ? "text-destructive" : "text-muted-foreground")}>
                    {daysLeft} {daysLeft === 1 ? "day" : "days"} left
                  </span>
                </dd>
              </div>
            </dl>
          ) : (
            <div className="mt-4 space-y-1 text-sm">
              <p className="text-lg font-semibold">Free</p>
              <p className="text-muted-foreground">
                Up to {quota.limit} listings, no featured boosts. Buy a package to post more and feature your
                listings.
              </p>
            </div>
          )}
        </section>

        <section className="space-y-5 rounded-xl border bg-card p-5 shadow-xs">
          <h2 className="flex items-center gap-2 font-semibold">
            <RocketIcon className="size-4 text-primary" />
            Usage
          </h2>
          {isAdmin ? (
            <p className="text-sm text-muted-foreground">You have {quota.used} listings. No limit applies.</p>
          ) : (
            <UsageMeter
              label="Listings"
              used={quota.used}
              total={quota.limit}
              hint={
                quota.canCreate
                  ? "Pending, live and rejected listings count. Sold listings don't."
                  : "Limit reached. Upgrade your plan or delete listings you no longer need."
              }
            />
          )}
          {plan && plan.featuredSlots === 0 ? (
            <p className="text-sm text-muted-foreground">Featured slots: none on the {plan.packageName} plan.</p>
          ) : plan ? (
            <UsageMeter
              label="Featured slots used"
              used={plan.featuredUsed}
              total={plan.featuredSlots}
              hint={`Each boost features a listing for ${BOOST_DAYS} days. ${featuredNow} ${featuredNow === 1 ? "listing is" : "listings are"} featured right now.`}
            />
          ) : (
            !isAdmin && <p className="text-sm text-muted-foreground">Featured slots: none on the free plan.</p>
          )}
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <ReceiptIcon className="size-4 text-primary" />
          Payment history
        </h2>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
                <th scope="col" className="px-4 py-3 font-medium">Package</th>
                <th scope="col" className="px-4 py-3 font-medium">Amount</th>
                <th scope="col" className="px-4 py-3 font-medium">Method</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Reference / details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No payments yet.{" "}
                    {!isAdmin && (
                      <Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">
                        See plans
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{dateTimeFormat.format(p.createdAt)}</td>
                    <td className="px-4 py-3 font-medium">{p.packageName ?? "—"}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{formatPKRFull(p.amount)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        {PAYMENT_METHOD_LABELS[p.method]}
                        {p.isTest && <TestBadge />}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={p.status} />
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-muted-foreground">
                      {p.reference && <p className="font-mono break-all">{p.reference}</p>}
                      {p.failureReason && <p className="text-destructive">{p.failureReason}</p>}
                      {!p.reference && !p.failureReason && "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
