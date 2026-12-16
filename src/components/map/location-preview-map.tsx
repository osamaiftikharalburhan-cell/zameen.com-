"use client";

import dynamic from "next/dynamic";

import type { LocationPreviewMapProps } from "@/components/map/location-preview-map-inner";
import { Skeleton } from "@/components/ui/skeleton";

// Leaflet touches `window`, so the map only renders in the browser.
const LocationPreviewMapInner = dynamic(() => import("@/components/map/location-preview-map-inner"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

/** Fills its parent; give the parent a height. */
export function LocationPreviewMap(props: LocationPreviewMapProps) {
  return <LocationPreviewMapInner {...props} />;
}
