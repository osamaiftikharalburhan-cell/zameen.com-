import { MapPinIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { Badge } from "@/components/ui/badge";
import type { ProjectCardData } from "@/lib/queries/projects";
import { formatPKR } from "@/lib/utils";

export function ProjectCard({ project, priority = false }: { project: ProjectCardData; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-shadow focus-within:ring-[3px] focus-within:ring-ring/50 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Image
          src={project.coverImage}
          alt={project.name}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <ProjectStatusBadge status={project.status} className="shadow-sm" />
          {project.isFeatured && <Badge className="bg-amber-500 text-white shadow-sm">Featured</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="line-clamp-1 text-lg font-semibold">
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {project.name}
          </Link>
        </h2>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPinIcon className="size-4 shrink-0" />
          {project.city}
        </p>
        <p className="mt-auto border-t pt-3">
          <span className="block text-xs text-muted-foreground">Starting from</span>
          <span className="text-lg font-bold text-primary">{formatPKR(project.startingPrice)}</span>
        </p>
      </div>
    </article>
  );
}
