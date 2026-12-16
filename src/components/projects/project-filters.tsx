import Link from "next/link";

import { PROJECT_STATUS_LABELS, PROJECT_STATUSES } from "@/lib/constants";
import type { ProjectFilters as Filters } from "@/lib/queries/projects";
import { cn } from "@/lib/utils";

function projectsHref({ city, status }: Filters): string {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (status) params.set("status", status);
  const query = params.toString();
  return query ? `/projects?${query}` : "/projects";
}

function FilterRow({
  label,
  options,
}: {
  label: string;
  options: { label: string; href: string; active: boolean }[];
}) {
  return (
    <nav aria-label={`Filter by ${label.toLowerCase()}`} className="flex flex-wrap items-center justify-center gap-2">
      <span className="text-sm font-medium text-muted-foreground">{label}:</span>
      {options.map((option) => (
        <Link
          key={option.label}
          href={option.href}
          scroll={false}
          aria-current={option.active ? "true" : undefined}
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            option.active
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-background hover:bg-accent hover:text-accent-foreground",
          )}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}

/** City and status filters as plain links, so they work without JavaScript. */
export function ProjectFilters({ filters, cities }: { filters: Filters; cities: string[] }) {
  return (
    <div className="mb-8 space-y-3">
      <FilterRow
        label="City"
        options={[
          { label: "All", href: projectsHref({ ...filters, city: undefined }), active: !filters.city },
          ...cities.map((city) => ({
            label: city,
            href: projectsHref({ ...filters, city }),
            active: filters.city === city,
          })),
        ]}
      />
      <FilterRow
        label="Status"
        options={[
          { label: "All", href: projectsHref({ ...filters, status: undefined }), active: !filters.status },
          ...PROJECT_STATUSES.map((status) => ({
            label: PROJECT_STATUS_LABELS[status],
            href: projectsHref({ ...filters, status }),
            active: filters.status === status,
          })),
        ]}
      />
    </div>
  );
}
