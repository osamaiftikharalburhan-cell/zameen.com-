import { PencilIcon, PlusIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AdminTable, AdminTableHead, EmptyRow, Td, Th } from "@/components/admin/admin-table";
import { DeleteProjectButton } from "@/components/admin/delete-project-button";
import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { Button } from "@/components/ui/button";
import { requirePageRole } from "@/lib/auth-guard";
import { getProjects } from "@/lib/queries/projects";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Projects" };

export default async function AdminProjectsPage() {
  await requirePageRole(["ADMIN"], "/admin/projects");
  const projects = await getProjects();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {projects.length} {projects.length === 1 ? "project" : "projects"}
        </p>
        <Button asChild>
          <Link href="/admin/projects/new">
            <PlusIcon />
            New project
          </Link>
        </Button>
      </div>

      <AdminTable>
        <AdminTableHead>
          <Th>Project</Th>
          <Th>City</Th>
          <Th>Starting price</Th>
          <Th>Status</Th>
          <Th>Featured</Th>
          <Th className="text-right">
            <span className="sr-only">Actions</span>
          </Th>
        </AdminTableHead>
        <tbody className="divide-y">
          {projects.length === 0 ? (
            <EmptyRow colSpan={6}>No projects yet. Create the first one.</EmptyRow>
          ) : (
            projects.map((project) => (
              <tr key={project.id} className="transition-colors hover:bg-muted/30">
                <Td>
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                      <Image src={project.coverImage} alt="" fill sizes="64px" className="object-cover" />
                    </div>
                    <div className="min-w-0">
                      <Link href={`/projects/${project.slug}`} className="font-medium hover:underline">
                        {project.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{project.developerName}</p>
                    </div>
                  </div>
                </Td>
                <Td>{project.city}</Td>
                <Td className="font-semibold whitespace-nowrap">{formatPKR(project.startingPrice)}</Td>
                <Td>
                  <ProjectStatusBadge status={project.status} />
                </Td>
                <Td className="text-muted-foreground">{project.isFeatured ? "Yes" : "No"}</Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button asChild variant="ghost" size="icon-sm">
                      <Link href={`/admin/projects/${project.id}/edit`} aria-label={`Edit ${project.name}`}>
                        <PencilIcon />
                      </Link>
                    </Button>
                    <DeleteProjectButton projectId={project.id} name={project.name} />
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </AdminTable>
    </div>
  );
}
