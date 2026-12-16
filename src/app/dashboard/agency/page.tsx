import type { Metadata } from "next";

import { AgencyForm } from "@/components/dashboard/agency-form";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { formatLocalPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Agency profile" };

export default async function AgencyProfilePage() {
  const user = await requirePageRole(LISTING_ROLES, "/dashboard/agency");

  // Always the signed-in agent's own agency.
  const agency = await prisma.agency.findUnique({
    where: { ownerId: user.id },
    select: { name: true, description: true, phone: true, logo: true },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="rounded-xl border bg-card p-5 shadow-xs">
        <h2 className="text-lg font-semibold">Agency profile</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          {agency
            ? "Buyers see this on your public profile and next to your listings."
            : "You don't have an agency profile yet. Fill this in to show your agency on your listings."}
        </p>
        <AgencyForm
          initial={{
            name: agency?.name ?? "",
            description: agency?.description ?? "",
            phone: agency?.phone ? formatLocalPhone(agency.phone) : "",
            // The stored logo needs no publicId: unchanged logos aren't re-verified.
            logo: agency?.logo ? { url: agency.logo, publicId: null } : null,
          }}
          profileHref={user.role === "AGENT" ? `/agents/${user.id}` : null}
        />
      </section>

      <aside className="h-fit space-y-2 rounded-xl border bg-muted/40 p-5 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Tips</p>
        <p>A clear logo and a short description make buyers more likely to contact you.</p>
        <p>The office phone is shown on your public profile; your own number still appears on each listing.</p>
      </aside>
    </div>
  );
}
