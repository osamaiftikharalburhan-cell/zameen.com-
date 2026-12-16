"use client";

import { useEffect } from "react";

/**
 * Records one view per browser session (sessionStorage), and the server
 * additionally de-duplicates per visitor for 24 hours with a cookie.
 */
export function ViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    const key = `viewed:${propertyId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage can be unavailable (private mode); the server cookie still de-duplicates.
    }
    void fetch(`/api/properties/${propertyId}/view`, { method: "POST", keepalive: true }).catch(
      () => undefined,
    );
  }, [propertyId]);

  return null;
}
