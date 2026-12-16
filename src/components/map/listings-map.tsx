"use client";

import dynamic from "next/dynamic";

import type { ListingsMapProps } from "@/components/map/listings-map-inner";
import { Skeleton } from "@/components/ui/skeleton";

/** Same footprint as the real map, so the page doesn't jump when it loads. */
export function ListingsMapSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading map">
      <Skeleton className="h-5 w-64 max-w-full" />
      <Skeleton className="h-[65dvh] min-h-[360px] w-full rounded-xl lg:h-[calc(100dvh-14rem)] lg:min-h-[480px]" />
    </div>
  );
}

// Leaflet touches `window`, so the map only renders in the browser.
const ListingsMapInner = dynamic(() => import("@/components/map/listings-map-inner"), {
  ssr: false,
  loading: () => <ListingsMapSkeleton />,
});

export function ListingsMap(props: ListingsMapProps) {
  return <ListingsMapInner {...props} />;
}
