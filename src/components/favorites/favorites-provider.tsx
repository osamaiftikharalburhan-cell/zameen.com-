"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import type { ApiErrorBody } from "@/lib/api";

type FavoritesContextValue = {
  isLoggedIn: boolean;
  isFavorite: (propertyId: string) => boolean;
  /** Optimistically flips the favorite; reverts (with a toast) if the server rejects it. */
  toggle: (propertyId: string) => Promise<void>;
};

const FavoritesContext = createContext<FavoritesContextValue>({
  isLoggedIn: false,
  isFavorite: () => false,
  toggle: async () => undefined,
});

export function useFavorites(): FavoritesContextValue {
  return useContext(FavoritesContext);
}

/**
 * Holds the signed-in user's favorite property ids for the whole app, so every
 * heart (cards, detail page, /favorites) stays in sync without extra requests.
 * The root layout passes the ids from the server; remount with `key={userId}`
 * so logging in/out resets it.
 */
export function FavoritesProvider({
  isLoggedIn,
  initialIds,
  children,
}: {
  isLoggedIn: boolean;
  initialIds: string[];
  children: React.ReactNode;
}) {
  const [ids, setIds] = useState(() => new Set(initialIds));
  // Ignore repeat clicks on a heart until its request finishes (keeps requests in order).
  const pending = useRef(new Set<string>());

  const setFavorite = useCallback((propertyId: string, favorited: boolean) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (favorited) next.add(propertyId);
      else next.delete(propertyId);
      return next;
    });
  }, []);

  const toggle = useCallback(
    async (propertyId: string) => {
      if (pending.current.has(propertyId)) return;
      pending.current.add(propertyId);

      const favorited = !ids.has(propertyId);
      setFavorite(propertyId, favorited);

      try {
        const res = await fetch(`/api/favorites/${propertyId}`, {
          method: favorited ? "PUT" : "DELETE",
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
          throw new Error(body?.error ?? "Couldn't update your favorites. Please try again.");
        }
      } catch (error) {
        setFavorite(propertyId, !favorited);
        toast.error(
          error instanceof Error && error.message !== "Failed to fetch"
            ? error.message
            : "Network error — your favorites weren't updated.",
        );
      } finally {
        pending.current.delete(propertyId);
      }
    },
    [ids, setFavorite],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({ isLoggedIn, isFavorite: (propertyId) => ids.has(propertyId), toggle }),
    [ids, isLoggedIn, toggle],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
