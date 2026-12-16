import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FavoritesEmptyState, FavoritesGrid } from "@/components/favorites/favorites-grid";
import { PropertyCard } from "@/components/property/property-card";
import { getCurrentUser } from "@/lib/auth-guard";
import { getFavoriteProperties } from "@/lib/queries/properties";

export const metadata: Metadata = {
  title: "Favorites",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  // Middleware already requires login; this also covers stale/deleted sessions.
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent("/favorites")}`);

  const { items, unavailable } = await getFavoriteProperties(user.id);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
      <div className="mb-8 space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Saved properties</h1>
        <p className="text-muted-foreground">
          {items.length === 0
            ? "Properties you save will appear here."
            : `${items.length} saved ${items.length === 1 ? "property" : "properties"}`}
        </p>
      </div>

      {unavailable > 0 && (
        <p className="mb-6 rounded-lg border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          {unavailable} saved {unavailable === 1 ? "listing is" : "listings are"} no longer available
          (sold, removed or under review) and {unavailable === 1 ? "is" : "are"} hidden.
        </p>
      )}

      {items.length === 0 ? (
        <FavoritesEmptyState />
      ) : (
        <FavoritesGrid
          items={items.map((property, i) => ({
            id: property.id,
            card: <PropertyCard property={property} priority={i < 4} className="h-full" />,
          }))}
        />
      )}
    </div>
  );
}
