import { useSyncExternalStore } from "react";
import { z } from "zod";

import { MAX_COMPARE } from "@/lib/constants";

/**
 * Compare list kept in localStorage (survives reloads, synced across tabs).
 * Read it in components with `useCompareItems()`; change it with the actions below.
 */

export { MAX_COMPARE };

const STORAGE_KEY = "compare-properties";
const CHANGE_EVENT = "compare-properties-change";

const itemSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().max(200),
  imageUrl: z.string().nullable(),
});

export type CompareItem = z.infer<typeof itemSchema>;

const EMPTY: CompareItem[] = [];

// Used when localStorage is unavailable (e.g. blocked storage), so the feature still works per tab.
let memoryRaw: string | null = null;
let cachedRaw: string | null = null;
let cachedItems: CompareItem[] = EMPTY;

function getRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryRaw;
  }
}

function parse(raw: string | null): CompareItem[] {
  if (!raw) return EMPTY;
  try {
    const result = z.array(itemSchema).safeParse(JSON.parse(raw));
    return result.success ? result.data.slice(0, MAX_COMPARE) : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Returns the same array instance until the stored value changes (required by useSyncExternalStore). */
function getSnapshot(): CompareItem[] {
  const raw = getRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parse(raw);
  }
  return cachedItems;
}

function getServerSnapshot(): CompareItem[] {
  return EMPTY;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(items: CompareItem[]): void {
  const raw = JSON.stringify(items.slice(0, MAX_COMPARE));
  memoryRaw = raw;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Fall back to memoryRaw.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useCompareItems(): CompareItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export type AddResult = "added" | "exists" | "full";

export function addToCompare(item: CompareItem): AddResult {
  const items = getSnapshot();
  if (items.some((i) => i.id === item.id)) return "exists";
  if (items.length >= MAX_COMPARE) return "full";
  write([...items, item]);
  return "added";
}

export function removeFromCompare(id: string): void {
  write(getSnapshot().filter((i) => i.id !== id));
}

export function clearCompare(): void {
  write([]);
}

/** Replaces the whole list (used by /compare to match the URL). */
export function setCompareItems(items: CompareItem[]): void {
  write(items);
}

export function compareHref(ids: string[]): string {
  return ids.length > 0 ? `/compare?ids=${ids.map(encodeURIComponent).join(",")}` : "/compare";
}
