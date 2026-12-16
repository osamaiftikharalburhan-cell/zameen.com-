import { GraduationCapIcon, HospitalIcon, ShoppingBasketIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { getNearbyPlaces, type NearbyCategory } from "@/lib/nearby-places";

const CATEGORIES: { key: NearbyCategory; title: string; icon: typeof HospitalIcon }[] = [
  { key: "education", title: "Schools", icon: GraduationCapIcon },
  { key: "health", title: "Hospitals", icon: HospitalIcon },
  { key: "shopping", title: "Markets", icon: ShoppingBasketIcon },
];

function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.max(10, Math.round(meters / 10) * 10)} m` : `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Nearby schools, hospitals and markets (OpenStreetMap). Rendered inside
 * <Suspense> so a slow lookup never holds up the rest of the page.
 */
export async function NearbyPlaces({ latitude, longitude }: { latitude: number; longitude: number }) {
  const places = await getNearbyPlaces(latitude, longitude);

  if (!places) {
    return (
      <p className="text-sm text-muted-foreground">Nearby places couldn&apos;t be loaded right now.</p>
    );
  }

  const total = CATEGORIES.reduce((sum, c) => sum + places[c.key].length, 0);
  if (total === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No schools, hospitals or markets are mapped within 1.5 km on OpenStreetMap yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-3">
        {CATEGORIES.map(({ key, title, icon: Icon }) => (
          <div key={key} className="rounded-lg bg-muted/50 p-3">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Icon className="size-4 text-primary" />
              {title}
            </h3>
            {places[key].length === 0 ? (
              <p className="text-xs text-muted-foreground">None found within 1.5 km.</p>
            ) : (
              <ul className="space-y-1.5">
                {places[key].map((place) => (
                  <li key={place.id} className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex min-w-0 flex-col">
                      <span className="line-clamp-1">{place.name}</span>
                      <span className="text-xs text-muted-foreground">{place.kind}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {formatDistance(place.distanceMeters)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Distances are straight-line. Data ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          OpenStreetMap
        </a>{" "}
        contributors.
      </p>
    </div>
  );
}

export function NearbyPlacesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-3" aria-busy="true" aria-label="Loading nearby places">
      {CATEGORIES.map(({ key }) => (
        <div key={key} className="space-y-2 rounded-lg bg-muted/50 p-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}
