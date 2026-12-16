import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Middleware already blocks other roles; this re-checks against the database.
  const user = await requirePageRole(LISTING_ROLES, "/dashboard");
  const newLeads = await prisma.inquiry.count({
    where: { status: "NEW", property: { ownerId: user.id } },
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {user.role === "ADMIN" ? "Admin" : "Agent"} dashboard
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {user.name.split(" ")[0]}</h1>
        </div>
        <DashboardNav newLeads={newLeads} />
      </div>
      {children}
    </div>
  );
}
