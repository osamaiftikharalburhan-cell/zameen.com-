"use client";

import { HeartIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { useFavorites } from "@/components/favorites/favorites-provider";
import { Button } from "@/components/ui/button";

type FavoritesGridProps = {
  /** Server-rendered <PropertyCard />s, keyed by property id. */
  items: { id: string; card: React.ReactNode }[];
};

export function FavoritesEmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <HeartIcon className="size-7" />
      </span>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">No saved properties yet</h2>
        <p className="max-w-md text-muted-foreground">
          Tap the heart on any listing to save it here and come back to it later.
        </p>
      </div>
      <Button asChild>
        <Link href="/properties">Browse properties</Link>
      </Button>
    </div>
  );
}

/**
 * Hides a card as soon as its heart is un-toggled (optimistic), with an "Undo" toast.
 */
export function FavoritesGrid({ items }: FavoritesGridProps) {
  const { isFavorite, toggle } = useFavorites();
  const visible = items.filter((item) => isFavorite(item.id));

  // Always point at the latest context functions, so an Undo clicked seconds later
  // (after the card has unmounted and `ids` has changed) doesn't use a stale closure.
  const latest = useRef({ isFavorite, toggle });
  useEffect(() => {
    latest.current = { isFavorite, toggle };
  }, [isFavorite, toggle]);

  // Show an Undo toast for cards that just disappeared.
  const previous = useRef(new Set(visible.map((i) => i.id)));
  useEffect(() => {
    const now = new Set(visible.map((i) => i.id));
    for (const id of previous.current) {
      if (!now.has(id)) {
        toast("Removed from favorites", {
          // Fixed id: a repeat toast for the same card updates this one instead of stacking.
          id: `favorite-undo-${id}`,
          duration: 8000,
          action: {
            label: "Undo",
            onClick: () => {
              // Only re-save if it's still removed, so the toggle sends PUT (never DELETE).
              if (!latest.current.isFavorite(id)) void latest.current.toggle(id);
            },
          },
        });
      }
    }
    previous.current = now;
  }, [visible]);

  if (visible.length === 0) return <FavoritesEmptyState />;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {visible.map((item) => (
        <div key={item.id} className="h-full">
          {item.card}
        </div>
      ))}
    </div>
  );
}
