import { ListIcon, MapIcon } from "lucide-react";
import Link from "next/link";

import { propertiesHref, type ListingView, type PropertyFilters } from "@/lib/property-filters";
import { cn } from "@/lib/utils";

const OPTIONS: { value: ListingView; label: string; icon: typeof ListIcon }[] = [
  { value: "list", label: "List", icon: ListIcon },
  { value: "map", label: "Map", icon: MapIcon },
];

/** List / Map switch. Plain links, so the view lives in the URL (?view=map) with all filters. */
export function ViewToggle({ filters }: { filters: PropertyFilters }) {
  return (
    <div role="group" aria-label="Results view" className="inline-flex h-9 rounded-md border bg-background p-0.5">
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = filters.view === value;
        return (
          <Link
            key={value}
            href={propertiesHref(filters, { view: value, page: 1 })}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-[5px] px-3 text-sm font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </div>
  );
}
