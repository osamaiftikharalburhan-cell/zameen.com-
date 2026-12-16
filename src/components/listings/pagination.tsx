import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { propertiesHref, type PropertyFilters } from "@/lib/property-filters";
import { cn } from "@/lib/utils";

/** Page numbers to show: always first/last, a window around the current page, gaps as null. */
function pageWindow(current: number, total: number): (number | null)[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | null)[] = [];
  sorted.forEach((page, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && page - prev > 1) result.push(null);
    result.push(page);
  });
  return result;
}

export function Pagination({
  filters,
  totalPages,
}: {
  filters: PropertyFilters;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const current = Math.min(filters.page, totalPages);
  const href = (page: number) => propertiesHref(filters, { page });

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 pt-4">
      {current > 1 ? (
        <Button asChild variant="outline" size="icon" aria-label="Previous page">
          <Link href={href(current - 1)}>
            <ChevronLeftIcon />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="icon" disabled aria-label="Previous page">
          <ChevronLeftIcon />
        </Button>
      )}

      {pageWindow(current, totalPages).map((page, i) =>
        page === null ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground" aria-hidden>
            …
          </span>
        ) : (
          <Button
            key={page}
            asChild
            variant={page === current ? "default" : "outline"}
            size="icon"
            className={cn(page === current && "pointer-events-none")}
          >
            <Link
              href={href(page)}
              aria-label={`Page ${page}`}
              aria-current={page === current ? "page" : undefined}
            >
              {page}
            </Link>
          </Button>
        ),
      )}

      {current < totalPages ? (
        <Button asChild variant="outline" size="icon" aria-label="Next page">
          <Link href={href(current + 1)}>
            <ChevronRightIcon />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="icon" disabled aria-label="Next page">
          <ChevronRightIcon />
        </Button>
      )}
    </nav>
  );
}
