import { ProjectForm } from "@/components/admin/project-form";
import { requirePageRole } from "@/lib/auth-guard";

export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requirePageRole(["ADMIN"], "/admin/projects/new");
  return <ProjectForm />;
}
