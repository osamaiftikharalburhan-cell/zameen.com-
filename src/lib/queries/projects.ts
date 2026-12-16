import "server-only";

import type { Prisma, ProjectStatus } from "@prisma/client";
import { cache } from "react";

import { prisma } from "@/lib/prisma";

const cardSelect = {
  id: true,
  name: true,
  slug: true,
  city: true,
  developerName: true,
  coverImage: true,
  startingPrice: true,
  status: true,
  isFeatured: true,
} satisfies Prisma.ProjectSelect;

export type ProjectCardData = Omit<Prisma.ProjectGetPayload<{ select: typeof cardSelect }>, "startingPrice"> & {
  startingPrice: number;
};

export type ProjectFilters = { city?: string; status?: ProjectStatus };

/** Projects for /projects and the admin table: featured first, then newest. */
export async function getProjects({ city, status }: ProjectFilters = {}): Promise<ProjectCardData[]> {
  const rows = await prisma.project.findMany({
    where: { city, status },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    select: cardSelect,
  });
  return rows.map((row) => ({ ...row, startingPrice: Number(row.startingPrice) }));
}

/** Cities that have at least one project, for the filter. */
export async function getProjectCities(): Promise<string[]> {
  const rows = await prisma.project.findMany({
    distinct: ["city"],
    orderBy: { city: "asc" },
    select: { city: true },
  });
  return rows.map((row) => row.city);
}

/** One project by its URL slug. Cached per request (page + metadata). */
export const getProjectBySlug = cache(async (slug: string) => {
  const project = await prisma.project.findUnique({ where: { slug } });
  return project ? { ...project, startingPrice: Number(project.startingPrice) } : null;
});

export async function getProjectById(id: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  return project ? { ...project, startingPrice: Number(project.startingPrice) } : null;
}
