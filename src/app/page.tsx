import { Suspense } from "react";

import {
  FeaturedProperties,
  FeaturedPropertiesSkeleton,
} from "@/components/home/featured-properties";
import { HeroSection } from "@/components/home/hero-section";
import {
  LatestProperties,
  LatestPropertiesSkeleton,
} from "@/components/home/latest-properties";
import { PopularCities, PopularCitiesSkeleton } from "@/components/home/popular-cities";
import { WhyChooseUs } from "@/components/home/why-choose-us";

// Listings change often; render on each request.
export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <HeroSection />

      <Suspense fallback={<FeaturedPropertiesSkeleton />}>
        <FeaturedProperties />
      </Suspense>

      <Suspense fallback={<PopularCitiesSkeleton />}>
        <PopularCities />
      </Suspense>

      <Suspense fallback={<LatestPropertiesSkeleton />}>
        <LatestProperties />
      </Suspense>

      <WhyChooseUs />
    </>
  );
}
