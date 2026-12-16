import { EyeIcon, HouseIcon, PencilIcon, PlusIcon, RocketIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { BoostPropertyButton } from "@/components/dashboard/boost-property-button";
import { DeletePropertyButton } from "@/components/dashboard/delete-property-button";
import { StatusBadge } from "@/components/property/status-badge";
import { Button } from "@/components/ui/button";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { formatBillingDate, getActiveSubscription, getListingQuota, isFeaturedNow } from "@/lib/billing";
import { BOOST_DAYS, PROPERTY_TYPE_LABELS, PURPOSE_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatArea, formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My properties",
};

const dateFormat = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

export default async function MyPropertiesPage() {
  const user = await requirePageRole(LISTING_ROLES, "/dashboard/properties");

  // Always the signed-in user's own listings (admins see theirs here too).
  const properties = await prisma.property.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      purpose: true,
      type: true,
      price: true,
      area: true,
      areaUnit: true,
      city: true,
      locality: true,
      status: true,
      views: true,
      isFeatured: true,
      featuredUntil: true,
      createdAt: true,
      images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
    },
  });
  const [plan, quota] = await Promise.all([getActiveSubscription(user.id), getListingQuota(user.id)]);
  const isAdmin = user.role === "ADMIN";
  const now = new Date();

  const counts = properties.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {});

  if (properties.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <HouseIcon className="size-7" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">No properties yet</h2>
          <p className="text-muted-foreground">Post your first listing — it only takes a few minutes.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/properties/new">
            <PlusIcon />
            Add property
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{properties.length} listings</span>
        <span>·</span>
        <span>{counts.APPROVED ?? 0} live</span>
        <span>·</span>
        <span>{counts.PENDING ?? 0} pending review</span>
        {(counts.REJECTED ?? 0) > 0 && (
          <>
            <span>·</span>
            <span className="text-destructive">{counts.REJECTED} rejected</span>
          </>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border bg-card px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="text-muted-foreground">Plan: </span>
            <span className="font-medium">{isAdmin ? "Admin (no limits)" : (plan?.packageName ?? "Free")}</span>
          </span>
          {!isAdmin && (
            <span>
              <span className="text-muted-foreground">Listings: </span>
              <span className={quota.canCreate ? "font-medium" : "font-medium text-destructive"}>
                {quota.used} / {quota.limit}
              </span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <RocketIcon className="size-3.5 text-amber-500" />
            <span className="text-muted-foreground">Featured slots left: </span>
            <span className="font-medium">
              {plan ? `${plan.featuredLeft} of ${plan.featuredSlots}` : "none on this plan"}
            </span>
          </span>
        </div>
        <Button asChild variant="link" size="sm" className="h-auto self-start p-0 sm:self-auto">
          <Link href={plan ? "/dashboard/billing" : "/pricing"}>{plan ? "Manage billing" : "See plans"}</Link>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Property</th>
              <th scope="col" className="px-4 py-3 font-medium">Price</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Views</th>
              <th scope="col" className="px-4 py-3 font-medium">Added</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {properties.map((p) => {
              const cover = p.images[0]?.url;
              const featured = isFeaturedNow(p.isFeatured, p.featuredUntil, now);
              const featuredUntilLabel = featured
                ? p.featuredUntil
                  ? formatBillingDate(p.featuredUntil)
                  : "further notice"
                : null;
              return (
                <tr key={p.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                        {cover ? (
                          <Image src={cover} alt="" fill sizes="64px" className="object-cover" />
                        ) : (
                          <HouseIcon className="m-auto mt-3 size-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="max-w-xs truncate font-medium">{p.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {PROPERTY_TYPE_LABELS[p.type]} · {formatArea(p.area, p.areaUnit)} · {p.locality},{" "}
                          {p.city}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-semibold">{formatPKR(Number(p.price))}</p>
                    <p className="text-xs text-muted-foreground">{PURPOSE_LABELS[p.purpose]}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                    {featuredUntilLabel && (
                      <p className="mt-1 flex items-center gap-1 text-xs whitespace-nowrap text-amber-600 dark:text-amber-400">
                        <RocketIcon className="size-3" />
                        Featured until {featuredUntilLabel}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <EyeIcon className="size-3.5" />
                      {p.views}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {dateFormat.format(p.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <BoostPropertyButton
                        propertyId={p.id}
                        title={p.title}
                        status={p.status}
                        featuredUntilLabel={featuredUntilLabel}
                        slotsLeft={plan ? plan.featuredLeft : null}
                        planName={plan?.packageName ?? null}
                        boostDays={BOOST_DAYS}
                      />
                      <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit ${p.title}`}>
                        <Link href={`/dashboard/properties/${p.id}/edit`}>
                          <PencilIcon />
                        </Link>
                      </Button>
                      <DeletePropertyButton id={p.id} title={p.title} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
