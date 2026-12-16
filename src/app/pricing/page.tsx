import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CheckoutDialog } from "@/components/billing/checkout-dialog";
import { TestModeBanner } from "@/components/billing/test-mode-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser, type CurrentUser } from "@/lib/auth-guard";
import { formatBillingDate, getActiveSubscription, type ActivePlan } from "@/lib/billing";
import { BOOST_DAYS, FREE_LISTING_LIMIT } from "@/lib/constants";
import { getPaymentProviderInfo, type PaymentProviderInfo } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { cn, formatPKRFull } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Packages for property agents: more listings and featured boosts to reach more buyers.",
};

type PlanCardData = {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  maxListings: number;
  featuredSlots: number;
};

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>{children}</span>
    </li>
  );
}

function PlanShell({
  name,
  price,
  period,
  isCurrent,
  currentNote,
  features,
  action,
}: {
  name: string;
  price: string;
  period: string;
  isCurrent: boolean;
  currentNote?: string;
  features: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border bg-card p-6 shadow-xs",
        isCurrent && "border-primary ring-2 ring-primary/30",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{name}</h2>
        {isCurrent && <Badge>Current plan</Badge>}
      </div>
      <p className="mt-3">
        <span className="text-3xl font-bold tracking-tight">{price}</span>
        <span className="text-sm text-muted-foreground"> {period}</span>
      </p>
      {currentNote && <p className="mt-1 text-xs text-primary">{currentNote}</p>}
      <ul className="mt-5 flex-1 space-y-2 text-sm">{features}</ul>
      <div className="mt-6">{action}</div>
    </div>
  );
}

function PlanAction({
  pkg,
  user,
  plan,
  provider,
}: {
  pkg: PlanCardData;
  user: CurrentUser | null;
  plan: ActivePlan | null;
  provider: PaymentProviderInfo | null;
}) {
  if (!user) {
    return (
      <Button asChild className="w-full">
        <Link href="/login?callbackUrl=%2Fpricing">Log in to buy</Link>
      </Button>
    );
  }
  if (user.role !== "AGENT") {
    return (
      <Button className="w-full" variant="outline" disabled>
        {user.role === "ADMIN" ? "Admins have no limits" : "For agent accounts only"}
      </Button>
    );
  }
  if (!provider) {
    return (
      <Button className="w-full" variant="outline" disabled>
        Payments unavailable
      </Button>
    );
  }

  const isCurrent = plan?.packageId === pkg.id;
  return (
    <CheckoutDialog
      pkg={pkg}
      provider={provider}
      current={plan ? { packageId: plan.packageId, name: plan.packageName, endsOn: formatBillingDate(plan.endDate) } : null}
      triggerLabel={isCurrent ? "Renew plan" : plan ? `Switch to ${pkg.name}` : `Buy ${pkg.name}`}
      triggerVariant={isCurrent ? "outline" : "default"}
    />
  );
}

export default async function PricingPage() {
  const user = await getCurrentUser();
  const [packages, plan] = await Promise.all([
    prisma.package.findMany({
      where: { isActive: true },
      orderBy: [{ price: "asc" }, { name: "asc" }],
      select: { id: true, name: true, price: true, durationDays: true, maxListings: true, featuredSlots: true },
    }),
    user?.role === "AGENT" ? getActiveSubscription(user.id) : Promise.resolve(null),
  ]);
  const provider = getPaymentProviderInfo();
  const isAgent = user?.role === "AGENT";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Plans for agents</h1>
        <p className="mt-3 text-muted-foreground">
          List more properties and boost your best ones to the top of search results and the homepage.
        </p>
      </div>

      {provider?.isTestMode && <TestModeBanner className="mx-auto mt-6 max-w-2xl" />}

      {isAgent && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {plan ? (
            <>
              You&apos;re on the <span className="font-medium text-foreground">{plan.packageName}</span> plan until{" "}
              {formatBillingDate(plan.endDate)}.{" "}
            </>
          ) : (
            <>You&apos;re on the free plan. </>
          )}
          <Link href="/dashboard/billing" className="font-medium text-primary underline-offset-4 hover:underline">
            View billing
          </Link>
        </p>
      )}

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <PlanShell
          name="Free"
          price="PKR 0"
          period="forever"
          isCurrent={isAgent && !plan}
          features={
            <>
              <Feature>Up to {FREE_LISTING_LIMIT} listings</Feature>
              <Feature>Leads and inquiries dashboard</Feature>
              <li className="text-muted-foreground">No featured boosts</li>
            </>
          }
          action={
            user ? (
              <Button className="w-full" variant="outline" disabled>
                {isAgent && !plan ? "Your current plan" : "Included"}
              </Button>
            ) : (
              <Button asChild className="w-full" variant="outline">
                <Link href="/register">Create free account</Link>
              </Button>
            )
          }
        />

        {packages.map((pkg) => {
          const isCurrent = plan?.packageId === pkg.id;
          return (
            <PlanShell
              key={pkg.id}
              name={pkg.name}
              price={pkg.price === 0 ? "Free" : formatPKRFull(pkg.price)}
              period={`/ ${pkg.durationDays} days`}
              isCurrent={isCurrent}
              currentNote={isCurrent && plan ? `Active until ${formatBillingDate(plan.endDate)}` : undefined}
              features={
                <>
                  <Feature>Up to {pkg.maxListings.toLocaleString("en-PK")} listings</Feature>
                  {pkg.featuredSlots > 0 ? (
                    <Feature>
                      {pkg.featuredSlots} featured {pkg.featuredSlots === 1 ? "boost" : "boosts"} ({BOOST_DAYS} days
                      each)
                    </Feature>
                  ) : (
                    <li className="text-muted-foreground">No featured boosts</li>
                  )}
                  <Feature>Valid for {pkg.durationDays} days</Feature>
                  <Feature>Leads and inquiries dashboard</Feature>
                </>
              }
              action={<PlanAction pkg={pkg} user={user} plan={plan} provider={provider} />}
            />
          );
        })}
      </div>

      {packages.length === 0 && (
        <p className="mt-8 text-center text-muted-foreground">No paid packages are available right now.</p>
      )}
    </div>
  );
}
