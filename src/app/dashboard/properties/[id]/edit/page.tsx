import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/property/status-badge";
import { PropertyForm } from "@/components/property-form/property-form";
import { canManageProperty, LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { CITIES, type City } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import type { PropertyInput } from "@/lib/validations/property";

export const metadata: Metadata = {
  title: "Edit property",
};

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageRole(LISTING_ROLES, `/dashboard/properties/${id}/edit`);

  const property = await prisma.property.findUnique({
    where: { id },
    include: { images: { orderBy: { order: "asc" }, select: { url: true, publicId: true } } },
  });

  // Don't reveal whether someone else's listing exists.
  if (!property || !canManageProperty(user, property.ownerId)) notFound();

  const defaultValues: PropertyInput = {
    purpose: property.purpose,
    type: property.type,
    title: property.title,
    description: property.description,
    price: Number(property.price), // BigInt → number for the client
    city: (CITIES as readonly string[]).includes(property.city) ? (property.city as City) : "Lahore",
    locality: property.locality,
    address: property.address,
    latitude: property.latitude,
    longitude: property.longitude,
    area: property.area,
    areaUnit: property.areaUnit,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    features: property.features,
    images: property.images,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>Editing:</span>
        <span className="font-medium text-foreground">{property.title}</span>
        <StatusBadge status={property.status} />
      </div>
      <PropertyForm
        mode="edit"
        propertyId={property.id}
        defaultValues={defaultValues}
        isAdmin={user.role === "ADMIN"}
      />
    </div>
  );
}
