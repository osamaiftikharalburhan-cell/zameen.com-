import { HouseIcon } from "lucide-react";

import { SectionHeader } from "@/components/home/section-header";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyGridSkeleton } from "@/components/property/property-card-skeleton";
import { getLatestProperties } from "@/lib/queries/properties";

const TITLE = "Latest properties";
const DESCRIPTION = "Fresh listings added by agents across Pakistan.";
const ACTION = { label: "View all", href: "/properties" };

export async function LatestProperties() {
  const properties = await getLatestProperties(8);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
      <SectionHeader title={TITLE} description={DESCRIPTION} action={ACTION} />
      {properties.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center text-muted-foreground">
          <HouseIcon className="size-10" />
          <p>No properties listed yet. Check back soon!</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </section>
  );
}

export function LatestPropertiesSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20" aria-busy="true">
      <SectionHeader title={TITLE} description={DESCRIPTION} action={ACTION} />
      <PropertyGridSkeleton count={8} />
    </section>
  );
}
