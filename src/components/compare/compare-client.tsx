"use client";

import { GitCompareArrowsIcon, Loader2Icon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import {
  compareHref,
  MAX_COMPARE,
  removeFromCompare,
  setCompareItems,
  useCompareItems,
  type CompareItem,
} from "@/lib/compare-store";

/**
 * Keeps the URL (`/compare?ids=…`) and the saved compare list in step:
 * - no ids in the URL → load the saved list into the URL;
 * - ids in the URL (e.g. a shared link) → the saved list becomes what's on screen.
 */
export function CompareSync({ hasIds, items }: { hasIds: boolean; items: CompareItem[] }) {
  const router = useRouter();
  const saved = useCompareItems();

  useEffect(() => {
    if (!hasIds) {
      if (saved.length > 0) router.replace(compareHref(saved.map((i) => i.id)));
      return;
    }
    const same =
      saved.length === items.length && saved.every((item, i) => item.id === items[i]?.id);
    if (!same) setCompareItems(items);
    // Only react to the server-provided list; `saved` changes as a result of this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasIds, items, router]);

  return null;
}

export function RemoveFromCompareButton({
  id,
  title,
  remainingIds,
}: {
  id: string;
  title: string;
  remainingIds: string[];
}) {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Remove ${title} from comparison`}
      onClick={() => {
        removeFromCompare(id);
        router.replace(compareHref(remainingIds));
      }}
    >
      <XIcon />
    </Button>
  );
}

/** Shown when nothing is in the URL; waits briefly if a saved list is about to load. */
export function CompareEmptyState() {
  const saved = useCompareItems();

  if (saved.length > 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" />
        Loading your comparison…
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <GitCompareArrowsIcon className="size-7" />
      </span>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Nothing to compare yet</h2>
        <p className="max-w-md text-muted-foreground">
          Tick &quot;Compare&quot; on up to {MAX_COMPARE} properties, then open the comparison
          from the bar at the bottom of the screen.
        </p>
      </div>
      <Button asChild>
        <Link href="/properties">Browse properties</Link>
      </Button>
    </div>
  );
}
