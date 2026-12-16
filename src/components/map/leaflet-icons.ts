// Browser-only: imported by map components that are loaded with `ssr: false`.
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import { formatPriceShort } from "@/lib/utils";

/** Leaflet's default pin. Its default icon paths break under bundlers, so point at the bundled files. */
export const pinIcon = L.icon({
  iconUrl: markerIcon.src,
  iconRetinaUrl: markerIcon2x.src,
  shadowUrl: markerShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const priceIconCache = new Map<string, L.DivIcon>();

/**
 * Price "pill" marker, e.g. "1.5 Cr", with a small pointer under it.
 * Icons are cached because hundreds of markers often share the same label.
 */
export function priceIcon(price: number, featured: boolean): L.DivIcon {
  const label = formatPriceShort(price);
  const key = `${label}|${featured}`;
  const cached = priceIconCache.get(key);
  if (cached) return cached;

  // Rough text width: ~7px per character plus padding. Leaflet needs a size to anchor the icon.
  const width = Math.max(44, label.length * 7 + 20);
  const height = 26;
  const colors = featured
    ? "bg-amber-500 text-white border-amber-600 after:border-t-amber-500"
    : "bg-primary text-primary-foreground border-primary after:border-t-primary";

  const icon = L.divIcon({
    // An empty className drops Leaflet's default white square behind the icon.
    className: "",
    // `label` is built from a number by formatPriceShort, so it's safe to put in HTML.
    html: `<span class="relative flex h-full w-full items-center justify-center rounded-full border text-xs font-semibold whitespace-nowrap shadow-md transition-transform hover:scale-110 after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-x-[5px] after:border-t-[6px] after:border-x-transparent after:content-[''] ${colors}">${label}</span>`,
    iconSize: [width, height],
    iconAnchor: [width / 2, height + 6],
    popupAnchor: [0, -(height + 6)],
  });
  priceIconCache.set(key, icon);
  return icon;
}

/** Round count bubble for a cluster of markers; bigger clusters get a bigger bubble. */
export function clusterIcon(cluster: L.MarkerCluster): L.DivIcon {
  const count = cluster.getChildCount();
  const size = count < 10 ? 36 : count < 100 ? 44 : 52;
  return L.divIcon({
    className: "",
    html: `<span class="flex h-full w-full items-center justify-center rounded-full border-4 border-primary/30 bg-primary bg-clip-padding text-sm font-bold text-primary-foreground shadow-lg">${count}</span>`,
    iconSize: [size, size],
  });
}
