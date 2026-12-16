import { PropertySlider } from "@/components/home/property-slider";
import { SectionHeader } from "@/components/home/section-header";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyCardSkeleton } from "@/components/property/property-card-skeleton";
import { getFeaturedProperties } from "@/lib/queries/properties";

const TITLE = "Featured properties";
const DESCRIPTION = "Hand-picked listings from our top agents.";

export async function FeaturedProperties() {
  const properties = await getFeaturedProperties(10);

  if (properties.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
      <SectionHeader title={TITLE} description={DESCRIPTION} />
      <PropertySlider label={TITLE}>
        {properties.map((property, index) => (
          <PropertyCard key={property.id} property={property} priority={index < 2} className="h-full" />
        ))}
      </PropertySlider>
    </section>
  );
}

export function FeaturedPropertiesSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20" aria-busy="true">
      <SectionHeader title={TITLE} description={DESCRIPTION} />
      <div className="flex gap-5 overflow-hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <PropertyCardSkeleton
            key={i}
            className="w-[85%] shrink-0 sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] xl:w-[calc(25%-15px)]"
          />
        ))}
      </div>
    </section>
  );
}
