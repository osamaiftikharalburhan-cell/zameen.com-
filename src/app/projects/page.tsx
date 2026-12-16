import { Building2Icon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ProjectCard } from "@/components/projects/project-card";
import { ProjectFilters } from "@/components/projects/project-filters";
import { Button } from "@/components/ui/button";
import { CITIES, PROJECT_STATUSES, SITE_URL } from "@/lib/constants";
import { getProjectCities, getProjects, type ProjectFilters as Filters } from "@/lib/queries/projects";

export const metadata: Metadata = {
  title: "Projects and housing societies",
  description:
    "Browse housing societies and developments across Pakistan, with starting prices, payment plans and amenities.",
  alternates: { canonical: `${SITE_URL}/projects` },
};

export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Unknown values in the URL are ignored instead of causing an error. */
function parseFilters(params: Awaited<PageProps["searchParams"]>): Filters {
  return {
    city: CITIES.find((city) => city === params.city),
    status: PROJECT_STATUSES.find((status) => status === params.status),
  };
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const filters = parseFilters(await searchParams);
  const [projects, projectCities] = await Promise.all([getProjects(filters), getProjectCities()]);
  const hasFilters = Boolean(filters.city || filters.status);
  // Keep the selected city visible even when it has no projects.
  const cities =
    filters.city && !projectCities.includes(filters.city) ? [...projectCities, filters.city] : projectCities;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
      <div className="mx-auto mb-8 max-w-2xl space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
          Projects and housing societies
        </h1>
        <p className="text-pretty text-muted-foreground">
          Explore new developments across Pakistan with starting prices and payment plans.
        </p>
      </div>

      <ProjectFilters filters={filters} cities={cities} />

      {projects.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
          <Building2Icon className="size-10 text-muted-foreground" />
          <p className="text-muted-foreground">
            {hasFilters ? "No projects match these filters." : "No projects yet. Please check back soon."}
          </p>
          {hasFilters && (
            <Button asChild variant="outline">
              <Link href="/projects">Clear filters</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, i) => (
            <ProjectCard key={project.id} project={project} priority={i < 3} />
          ))}
        </div>
      )}
    </div>
  );
}
