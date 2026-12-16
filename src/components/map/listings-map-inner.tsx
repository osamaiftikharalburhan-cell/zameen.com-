"use client";

// Browser-only (Leaflet touches `window`): load through <ListingsMap />, which uses `ssr: false`.
import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { LoaderCircleIcon, MapPinOffIcon, SearchIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import { toast } from "sonner";

import { priceIcon } from "@/components/map/leaflet-icons";
import { MapPropertyPopup } from "@/components/map/map-property-popup";
import { MarkerClusterGroup } from "@/components/map/marker-cluster-group";
import { Button } from "@/components/ui/button";
import {
  filtersToSearchParams,
  withMapBounds,
  type MapBounds,
  type PropertyFilters,
} from "@/lib/property-filters";
import type { PropertyMapResult } from "@/lib/queries/properties";

export type ListingsMapProps = {
  filters: PropertyFilters;
  /** Server-loaded results for the current URL, so the first paint needs no extra request. */
  initial: PropertyMapResult;
  /** Area from the URL (?north=…), if the link was shared from "Search this area". */
  initialBounds: MapBounds | null;
  /** Where to look when there are no results and no bounds (selected city or Pakistan). */
  fallbackCenter: [number, number];
  fallbackZoom: number;
};

// Leaflet's own popup styles (margins, white background, `p` margins) are reset so
// the mini card fills the popup and follows the light/dark theme.
const POPUP_CLASS = [
  "[&_.leaflet-popup-content-wrapper]:overflow-hidden [&_.leaflet-popup-content-wrapper]:rounded-xl",
  "[&_.leaflet-popup-content-wrapper]:bg-card [&_.leaflet-popup-content-wrapper]:p-0 [&_.leaflet-popup-tip]:bg-card",
  "[&_.leaflet-popup-content]:m-0 [&_.leaflet-popup-content_p]:m-0",
  "[&_.leaflet-popup-close-button]:text-white! [&_.leaflet-popup-close-button]:drop-shadow",
].join(" ");

// maxZoom stops a single result from zooming all the way in.
const FIT_OPTIONS: L.FitBoundsOptions = { padding: [40, 40], maxZoom: 15 };

function toMapBounds(bounds: L.LatLngBounds): MapBounds {
  return {
    north: Math.min(90, bounds.getNorth()),
    south: Math.max(-90, bounds.getSouth()),
    east: Math.min(180, bounds.getEast()),
    west: Math.max(-180, bounds.getWest()),
  };
}

/**
 * Reports pans and zooms made by the user. Only `dragend` / `zoomend` count, so
 * a popup auto-panning into view doesn't trigger "Search this area".
 */
function UserMoveListener({ onMove, onReady }: { onMove: () => void; onReady: (map: L.Map) => void }) {
  const map = useMapEvents({ dragend: onMove, zoomend: onMove });
  useEffect(() => onReady(map), [map, onReady]);
  return null;
}

export default function ListingsMapInner({
  filters,
  initial,
  initialBounds,
  fallbackCenter,
  fallbackZoom,
}: ListingsMapProps) {
  const [result, setResult] = useState(initial);
  const [moved, setMoved] = useState(false);
  const [loading, setLoading] = useState(false);
  const mapRef = useRef<L.Map | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  // Initial view: the shared area, else fit all results, else the city / Pakistan centre.
  // Only used when the map is created; later searches don't move the map.
  const [fitBounds] = useState<L.LatLngBounds | null>(() => {
    if (initialBounds) {
      return L.latLngBounds(
        [initialBounds.south, initialBounds.west],
        [initialBounds.north, initialBounds.east],
      );
    }
    if (initial.items.length > 0) {
      return L.latLngBounds(initial.items.map((p): L.LatLngTuple => [p.latitude, p.longitude]));
    }
    return null;
  });

  async function searchThisArea() {
    const map = mapRef.current;
    if (!map) return;

    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);

    const params = withMapBounds(
      filtersToSearchParams({ ...filters, view: "map", page: 1 }),
      toMapBounds(map.getBounds()),
    );

    try {
      const res = await fetch(`/api/properties?${params.toString()}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as PropertyMapResult;
      setResult({ items: data.items, total: data.total, limit: data.limit, truncated: data.truncated });
      setMoved(false);
      // Make the area part of the link (shareable) without re-rendering the page on the server.
      window.history.replaceState(null, "", `/properties?${params.toString()}`);
    } catch {
      if (controller.signal.aborted) return;
      toast.error("Couldn't load properties for this area. Please try again.");
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  const markers = useMemo(
    () =>
      result.items.map((property) => (
        <Marker
          key={property.id}
          position={[property.latitude, property.longitude]}
          icon={priceIcon(property.price, property.isFeatured)}
          title={property.title}
          alt={property.title}
          riseOnHover
        >
          <Popup className={POPUP_CLASS} minWidth={240} maxWidth={240} autoPanPadding={[24, 24]}>
            <MapPropertyPopup property={property} />
          </Popup>
        </Marker>
      )),
    [result.items],
  );

  const count = result.total;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {result.truncated ? (
          <>
            Showing <span className="font-medium text-foreground">{result.items.length}</span> of{" "}
            <span className="font-medium text-foreground">{count.toLocaleString("en-PK")}</span> properties
            — zoom in or add filters to see the rest.
          </>
        ) : (
          <>
            <span className="font-medium text-foreground">{count.toLocaleString("en-PK")}</span>{" "}
            {count === 1 ? "property" : "properties"} on the map. Listings without a map location
            aren&apos;t shown.
          </>
        )}
      </p>

      {/* `isolate` keeps Leaflet's high z-indexes from covering the sticky navbar and sheets. */}
      <div className="relative isolate h-[65dvh] min-h-[360px] overflow-hidden rounded-xl border bg-muted lg:h-[calc(100dvh-14rem)] lg:min-h-[480px]">
        <MapContainer
          {...(fitBounds
            ? { bounds: fitBounds, boundsOptions: FIT_OPTIONS }
            : { center: fallbackCenter, zoom: fallbackZoom })}
          minZoom={4}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <UserMoveListener
            onMove={() => setMoved(true)}
            onReady={(map) => {
              mapRef.current = map;
            }}
          />
          <MarkerClusterGroup>{markers}</MarkerClusterGroup>
        </MapContainer>

        {(moved || loading) && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[1000] flex justify-center px-3">
            <Button
              type="button"
              size="sm"
              onClick={() => void searchThisArea()}
              disabled={loading}
              className="pointer-events-auto rounded-full shadow-lg"
            >
              {loading ? <LoaderCircleIcon className="animate-spin" /> : <SearchIcon />}
              {loading ? "Searching…" : "Search this area"}
            </Button>
          </div>
        )}

        {result.items.length === 0 && !loading && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-[1000] flex justify-center px-3">
            <p className="flex items-center gap-2 rounded-full border bg-background/95 px-4 py-2 text-sm shadow-md backdrop-blur">
              <MapPinOffIcon className="size-4 text-muted-foreground" />
              No properties with a map location here. Try moving the map or changing filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
