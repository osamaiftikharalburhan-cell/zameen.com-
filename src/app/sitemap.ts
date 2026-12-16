import type { MetadataRoute } from "next";

import { CITIES, SITE_URL } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { DEFAULT_FILTERS, propertiesHref } from "@/lib/property-filters";

/** Rebuilt at most once an hour; new listings show up in the sitemap within that time. */
export const revalidate = 3600;

/** A sitemap file may list at most 50,000 URLs. */
const MAX_PROPERTY_URLS = 45_000;

/** Next.js writes these values into the XML as-is, so `&` in query strings must be escaped. */
function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function absolute(path: string): string {
  return xmlEscape(`${SITE_URL}${path}`);
}

function staticEntries(now: Date): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: absolute("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absolute("/properties"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    {
      url: absolute(propertiesHref({ ...DEFAULT_FILTERS, purpose: "SALE" })),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: absolute(propertiesHref({ ...DEFAULT_FILTERS, purpose: "RENT" })),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    { url: absolute("/pricing"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  // City landing pages ("Property for sale in Lahore", …).
  for (const city of CITIES) {
    for (const purpose of ["SALE", "RENT"] as const) {
      pages.push({
        url: absolute(propertiesHref({ ...DEFAULT_FILTERS, purpose, city })),
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  }
  return pages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages = staticEntries(now);

  try {
    const [properties, agents] = await Promise.all([
      prisma.property.findMany({
        where: { status: "APPROVED" },
        orderBy: { updatedAt: "desc" },
        take: MAX_PROPERTY_URLS,
        select: {
          id: true,
          updatedAt: true,
          images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
        },
      }),
      // Public agent profiles that actually have something to show.
      prisma.user.findMany({
        where: { role: "AGENT", isBlocked: false, properties: { some: { status: "APPROVED" } } },
        select: { id: true, updatedAt: true },
        take: 5_000,
      }),
    ]);

    return [
      ...pages,
      ...properties.map((p) => ({
        url: absolute(`/properties/${p.id}`),
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
        images: p.images.map((image) => xmlEscape(image.url)),
      })),
      ...agents.map((a) => ({
        url: absolute(`/agents/${a.id}`),
        lastModified: a.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.4,
      })),
    ];
  } catch (error) {
    // Still serve the static pages if the database is unreachable.
    console.error("[sitemap] could not load listings", error);
    return pages;
  }
}
