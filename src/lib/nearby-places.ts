import "server-only";

import { unstable_cache } from "next/cache";
import { z } from "zod";

/**
 * Schools, hospitals and markets near a point, from the free OpenStreetMap
 * Overpass API. Results are cached for a week per location. Any failure
 * (timeout, rate limit, bad response) returns `null` and is NOT cached,
 * so the next visitor tries again.
 */

export type NearbyCategory = "education" | "health" | "shopping";

export type NearbyPlace = {
  id: string;
  name: string;
  /** e.g. "School", "Hospital", "Supermarket". */
  kind: string;
  distanceMeters: number;
};

export type NearbyPlaces = Record<NearbyCategory, NearbyPlace[]>;

// Tried in order until one answers. Public servers are often busy or rate-limited,
// so set OVERPASS_API_URL (comma-separated) to your own instance in production.
const DEFAULT_OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
const OVERPASS_URLS = (() => {
  const configured = (process.env.OVERPASS_API_URL ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_OVERPASS_URLS;
})();
const RADIUS_METERS = 1500;
const TIMEOUT_MS = 10_000;
const PER_CATEGORY = 5;
const CACHE_SECONDS = 60 * 60 * 24 * 7;

const KINDS: Record<string, { category: NearbyCategory; label: string }> = {
  "amenity=school": { category: "education", label: "School" },
  "amenity=college": { category: "education", label: "College" },
  "amenity=university": { category: "education", label: "University" },
  "amenity=hospital": { category: "health", label: "Hospital" },
  "amenity=clinic": { category: "health", label: "Clinic" },
  "amenity=marketplace": { category: "shopping", label: "Market" },
  "shop=supermarket": { category: "shopping", label: "Supermarket" },
  "shop=mall": { category: "shopping", label: "Shopping mall" },
  "shop=department_store": { category: "shopping", label: "Department store" },
};

function buildQuery(lat: number, lng: number): string {
  const around = `(around:${RADIUS_METERS},${lat},${lng})`;
  return `[out:json][timeout:${Math.floor(TIMEOUT_MS / 1000)}];
(
  nwr${around}["amenity"~"^(school|college|university|hospital|clinic|marketplace)$"]["name"];
  nwr${around}["shop"~"^(supermarket|mall|department_store)$"]["name"];
);
out center tags 150;`;
}

const coordsSchema = z.object({ lat: z.number(), lon: z.number() });
const responseSchema = z.object({
  elements: z.array(
    z.object({
      type: z.string(),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      center: coordsSchema.optional(),
      tags: z.record(z.string(), z.string()).optional(),
    }),
  ),
});

/** Great-circle distance in metres. */
function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function kindOf(tags: Record<string, string>): (typeof KINDS)[string] | undefined {
  return (
    (tags.amenity ? KINDS[`amenity=${tags.amenity}`] : undefined) ??
    (tags.shop ? KINDS[`shop=${tags.shop}`] : undefined)
  );
}

type OverpassElement = z.infer<typeof responseSchema>["elements"][number];

/** Raw elements from the first Overpass server that answers. Throws if none do. */
async function queryOverpass(lat: number, lng: number): Promise<OverpassElement[]> {
  const body = new URLSearchParams({ data: buildQuery(lat, lng) }).toString();
  let lastError: unknown = new Error("No Overpass server configured");

  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          // Overpass asks clients to identify themselves.
          "User-Agent": "RealEstateApp/1.0 (nearby places)",
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        // Caching is handled by unstable_cache below.
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`${new URL(url).host} responded with ${res.status}`);

      const parsed = responseSchema.safeParse(await res.json());
      if (!parsed.success) throw new Error(`${new URL(url).host} sent an unexpected response`);
      return parsed.data.elements;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function fetchNearbyPlaces(lat: number, lng: number): Promise<NearbyPlaces> {
  // Throwing (instead of returning empty lists) keeps failures out of the cache.
  const elements = await queryOverpass(lat, lng);

  const result: NearbyPlaces = { education: [], health: [], shopping: [] };
  const seen = new Set<string>();

  for (const element of elements) {
    const tags = element.tags ?? {};
    const name = (tags["name:en"] ?? tags.name)?.trim();
    const kind = kindOf(tags);
    const point = element.center ?? (element.lat !== undefined && element.lon !== undefined
      ? { lat: element.lat, lon: element.lon }
      : undefined);
    if (!name || !kind || !point) continue;

    // The same place is often mapped twice (e.g. a node and a building outline).
    const dedupeKey = `${kind.category}|${name.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    result[kind.category].push({
      id: `${element.type}/${element.id}`,
      name,
      kind: kind.label,
      distanceMeters: Math.round(distanceMeters(lat, lng, point.lat, point.lon)),
    });
  }

  for (const category of Object.keys(result) as NearbyCategory[]) {
    result[category] = result[category]
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, PER_CATEGORY);
  }
  return result;
}

const cachedNearbyPlaces = unstable_cache(fetchNearbyPlaces, ["nearby-places-v1"], {
  revalidate: CACHE_SECONDS,
});

/** Nearby places, or `null` if they couldn't be loaded right now. Never throws. */
export async function getNearbyPlaces(lat: number, lng: number): Promise<NearbyPlaces | null> {
  // ~11 m precision: nearby listings share a cache entry, results barely change.
  const roundedLat = Math.round(lat * 1e4) / 1e4;
  const roundedLng = Math.round(lng * 1e4) / 1e4;
  try {
    return await cachedNearbyPlaces(roundedLat, roundedLng);
  } catch (error) {
    console.warn("[nearby-places] lookup failed:", error instanceof Error ? error.message : error);
    return null;
  }
}
