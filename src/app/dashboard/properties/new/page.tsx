import { CircleAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PropertyForm } from "@/components/property-form/property-form";
import { Button } from "@/components/ui/button";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { getListingQuota, listingLimitMessage } from "@/lib/billing";

export const metadata: Metadata = {
  title: "Add property",
};

export default async function NewPropertyPage() {
  const user = await requirePageRole(LISTING_ROLES, "/dashboard/properties/new");
  const isAdmin = user.role === "ADMIN";

  // Checked again (under a lock) by POST /api/properties; this just saves the
  // agent from filling in the whole form first.
  const quota = isAdmin ? null : await getListingQuota(user.id);

  if (quota && !quota.canCreate) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-xl border border-dashed px-6 py-14 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlertIcon className="size-7" />
        </span>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Listing limit reached</h2>
          <p className="text-muted-foreground">{listingLimitMessage(quota)}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/pricing">See plans</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/properties">Manage listings</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {quota && (
        <p className="text-right text-xs text-muted-foreground">
          {quota.used} of {quota.limit} listings used on {quota.planName ? `the ${quota.planName} plan` : "the free plan"}
          {" · "}
          <Link href="/pricing" className="text-primary underline-offset-4 hover:underline">
            Upgrade
          </Link>
        </p>
      )}
      <PropertyForm mode="create" isAdmin={isAdmin} />
    </div>
  );
}
