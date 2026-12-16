import type { Metadata } from "next";

import { AdminNav } from "@/components/admin/admin-nav";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: { default: "Admin panel", template: "%s — Admin" },
  robots: { index: false },
};

// Admin data changes constantly and must never be cached.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Middleware checks the JWT; this re-checks the role (and blocked flag) in the database.
  await requirePageRole(["ADMIN"], "/admin");

  const [pendingCount, openReportCount] = await Promise.all([
    prisma.property.count({ where: { status: "PENDING" } }),
    prisma.propertyReport.count({ where: { status: "OPEN" } }),
  ]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Admin panel</p>
          <h1 className="text-2xl font-bold tracking-tight">Moderation &amp; settings</h1>
        </div>
        <AdminNav pendingCount={pendingCount} openReportCount={openReportCount} />
      </div>
      {children}
    </div>
  );
}
