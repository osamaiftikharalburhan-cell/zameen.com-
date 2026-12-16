import { notFound } from "next/navigation";

import { ProjectForm } from "@/components/admin/project-form";
import { requirePageRole } from "@/lib/auth-guard";
import { CITIES } from "@/lib/constants";
import { getProjectById } from "@/lib/queries/projects";

export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePageRole(["ADMIN"], `/admin/projects/${id}/edit`);

  const project = await getProjectById(id);
  if (!project) notFound();

  return (
    <ProjectForm
      projectId={project.id}
      initial={{
        name: project.name,
        slug: project.slug,
        city: CITIES.find((city) => city === project.city),
        developerName: project.developerName,
        description: project.description,
        coverImage: project.coverImage,
        images: project.images,
        startingPrice: project.startingPrice,
        status: project.status,
        paymentPlan: project.paymentPlan ?? "",
        amenities: project.amenities,
        latitude: project.latitude,
        longitude: project.longitude,
        isFeatured: project.isFeatured,
      }}
    />
  );
}
