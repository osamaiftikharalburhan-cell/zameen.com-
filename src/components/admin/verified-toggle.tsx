"use client";

import { BadgeCheckIcon, Loader2Icon } from "lucide-react";

import { useAdminAction } from "@/components/admin/use-admin-action";
import { setPropertyVerified, setUserVerified } from "@/lib/admin-actions";
import { cn } from "@/lib/utils";

/** "Verified" badge toggle for a listing or a user (agent). */
export function VerifiedToggle({
  target,
  id,
  verified,
  label,
}: {
  target: "property" | "user";
  id: string;
  verified: boolean;
  /** Name used in the accessible label, e.g. the listing title. */
  label: string;
}) {
  const { pending, run } = useAdminAction();
  const action = target === "property" ? setPropertyVerified : setUserVerified;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={verified}
      aria-label={`Verified badge for ${label}`}
      disabled={pending}
      onClick={() => run(() => action(id, !verified))}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
        verified
          ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {pending ? <Loader2Icon className="size-3.5 animate-spin" /> : <BadgeCheckIcon className="size-3.5" />}
      {verified ? "Verified" : "Not verified"}
    </button>
  );
}
