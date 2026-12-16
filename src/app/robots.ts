import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private areas, the API, and per-user pages have nothing worth indexing.
        disallow: [
          "/admin",
          "/dashboard",
          "/api",
          "/favorites",
          "/notifications",
          "/my-inquiries",
          "/compare",
          "/login",
          "/register",
          "/unauthorized",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
