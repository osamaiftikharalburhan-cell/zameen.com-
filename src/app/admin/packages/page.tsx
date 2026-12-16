import { AdminTable, AdminTableHead, EmptyRow, Td, Th } from "@/components/admin/admin-table";
import { PackageFormDialog } from "@/components/admin/package-form-dialog";
import { DeletePackageButton, PackageActiveToggle } from "@/components/admin/package-row-actions";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { formatPKR, formatPKRFull } from "@/lib/utils";

export const metadata = { title: "Packages" };

export default async function AdminPackagesPage() {
  await requirePageRole(["ADMIN"], "/admin/packages");

  const packages = await prisma.package.findMany({
    orderBy: [{ price: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      price: true,
      durationDays: true,
      maxListings: true,
      featuredSlots: true,
      isActive: true,
      _count: { select: { subscriptions: true } },
      subscriptions: { where: { status: "ACTIVE", endDate: { gte: new Date() } }, select: { id: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {packages.length} {packages.length === 1 ? "package" : "packages"} ·{" "}
          {packages.filter((p) => p.isActive).length} active
        </p>
        <PackageFormDialog mode="create" />
      </div>

      <AdminTable minWidth={820}>
        <AdminTableHead>
          <Th>Package</Th>
          <Th>Price</Th>
          <Th>Duration</Th>
          <Th>Listings</Th>
          <Th>Featured</Th>
          <Th>Subscribers</Th>
          <Th>Active</Th>
          <Th className="text-right">
            <span className="sr-only">Actions</span>
          </Th>
        </AdminTableHead>
        <tbody className="divide-y">
          {packages.length === 0 ? (
            <EmptyRow colSpan={8}>No packages yet. Create the first one.</EmptyRow>
          ) : (
            packages.map((pkg) => (
              <tr key={pkg.id} className="transition-colors hover:bg-muted/30">
                <Td className="font-medium">{pkg.name}</Td>
                <Td className="whitespace-nowrap">
                  <p className="font-semibold">{pkg.price === 0 ? "Free" : formatPKR(pkg.price)}</p>
                  {pkg.price > 0 && <p className="text-xs text-muted-foreground">{formatPKRFull(pkg.price)}</p>}
                </Td>
                <Td className="whitespace-nowrap">{pkg.durationDays} days</Td>
                <Td>{pkg.maxListings.toLocaleString("en-PK")}</Td>
                <Td>{pkg.featuredSlots}</Td>
                <Td className="text-muted-foreground">
                  {pkg.subscriptions.length} active
                  <span className="block text-xs">{pkg._count.subscriptions} total</span>
                </Td>
                <Td>
                  <PackageActiveToggle packageId={pkg.id} name={pkg.name} active={pkg.isActive} />
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <PackageFormDialog
                      mode="edit"
                      packageId={pkg.id}
                      initial={{
                        name: pkg.name,
                        price: pkg.price,
                        durationDays: pkg.durationDays,
                        maxListings: pkg.maxListings,
                        featuredSlots: pkg.featuredSlots,
                        isActive: pkg.isActive,
                      }}
                    />
                    <DeletePackageButton packageId={pkg.id} name={pkg.name} subscriptions={pkg._count.subscriptions} />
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
