"use client";

import { toast } from "sonner";

import {
  addToCompare,
  MAX_COMPARE,
  removeFromCompare,
  useCompareItems,
  type CompareItem,
} from "@/lib/compare-store";
import { cn } from "@/lib/utils";

/** "Compare" checkbox shown on property cards. */
export function CompareToggle({ item, className }: { item: CompareItem; className?: string }) {
  const items = useCompareItems();
  const checked = items.some((i) => i.id === item.id);

  function handleChange() {
    if (checked) {
      removeFromCompare(item.id);
      return;
    }
    if (addToCompare(item) === "full") {
      toast.error(`You can compare up to ${MAX_COMPARE} properties. Remove one first.`);
    }
  }

  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm backdrop-blur transition-colors",
        checked ? "bg-primary text-primary-foreground" : "bg-white/90 text-gray-800 hover:bg-white",
        className,
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={handleChange}
        className="size-3.5 accent-white"
        aria-label={`Compare ${item.title}`}
      />
      Compare
    </label>
  );
}
