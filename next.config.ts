import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Hosts that serve listing photos (also allowed in next/image below). */
const IMAGE_HOSTS = [
  "https://res.cloudinary.com",
  "https://images.unsplash.com",
  "https://picsum.photos",
  "https://fastly.picsum.photos",
];

/** OpenStreetMap raster tiles (the maps use tile.openstreetmap.org). */
const MAP_TILE_HOSTS = ["https://tile.openstreetmap.org", "https://*.tile.openstreetmap.org"];

/**
 * Content Security Policy.
 *
 * - script-src needs 'unsafe-inline' because the App Router streams inline
 *   <script> tags for hydration. Removing it requires a per-request nonce set in
 *   middleware, which makes every page dynamic. 'unsafe-eval' is dev-only (React
 *   Refresh / error overlay).
 * - style-src 'unsafe-inline' is needed by Leaflet and Radix (inline style attributes).
 * - connect-src allows the direct browser → Cloudinary upload API.
 * - Nearby places (Overpass) and payments are called from the server, so they don't
 *   need to be listed here.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${[...IMAGE_HOSTS, ...MAP_TILE_HOSTS].join(" ")}`,
  "font-src 'self' data:",
  `connect-src 'self' https://api.cloudinary.com${isDev ? " ws: wss:" : ""}`,
  "media-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Older browsers that ignore frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // HSTS only makes sense over HTTPS (Vercel always serves HTTPS).
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: IMAGE_HOSTS.map((origin) => ({
      protocol: "https" as const,
      hostname: new URL(origin).hostname,
    })),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // API responses are per-user JSON; never let a shared cache keep them.
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
    ];
  },
};

export default nextConfig;
