import { BadgeCheckIcon, BathIcon, BedDoubleIcon, HouseIcon, MapPinIcon, RulerIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CompareToggle } from "@/components/compare/compare-toggle";
import { FavoriteButton } from "@/components/property/favorite-button";
import { Badge } from "@/components/ui/badge";
import { PROPERTY_TYPE_LABELS, PURPOSE_LABELS } from "@/lib/constants";
import type { PropertyCardData } from "@/lib/queries/properties";
import { cn, formatArea, formatPrice } from "@/lib/utils";

type PropertyCardProps = {
  property: PropertyCardData;
  /** Set on above-the-fold cards so the image loads eagerly. */
  priority?: boolean;
  className?: string;
};

export function PropertyCard({ property, priority = false, className }: PropertyCardProps) {
  const {
    id,
    title,
    purpose,
    type,
    price,
    area,
    areaUnit,
    bedrooms,
    bathrooms,
    city,
    locality,
    imageUrl,
    isVerified,
    isFeatured,
  } = property;

  const href = `/properties/${id}`;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-shadow hover:shadow-lg",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <HouseIcon className="size-10" />
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {isFeatured && (
            <Badge className="bg-amber-500 text-white shadow-sm">Featured</Badge>
          )}
          <Badge variant="secondary" className="bg-white/90 text-gray-800 shadow-sm backdrop-blur">
            {PURPOSE_LABELS[purpose]}
          </Badge>
        </div>

        {/* z-10 keeps it above the stretched title link so it stays clickable. */}
        <CompareToggle
          item={{ id, title, imageUrl }}
          className="absolute bottom-3 left-3 z-10"
        />
      </div>

      {/* Sits above the stretched link below so it stays clickable. */}
      <FavoriteButton
        propertyId={id}
        propertyTitle={title}
        className="absolute top-3 right-3 z-10"
      />

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-lg font-bold text-primary">
            <span className="mr-1 text-xs font-medium text-muted-foreground">PKR</span>
            {formatPrice(price)}
            {purpose === "RENT" && (
              <span className="text-xs font-normal text-muted-foreground"> /month</span>
            )}
          </p>
          {isVerified && (
            <Badge variant="outline" className="shrink-0 border-primary/30 text-primary">
              <BadgeCheckIcon />
              Verified
            </Badge>
          )}
        </div>

        <h3 className="line-clamp-1 font-semibold">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {title}
          </Link>
        </h3>

        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPinIcon className="size-4 shrink-0" />
          <span className="line-clamp-1">
            {locality}, {city}
          </span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-sm text-muted-foreground">
          {bedrooms !== null && (
            <span className="flex items-center gap-1.5" title="Bedrooms">
              <BedDoubleIcon className="size-4" />
              {bedrooms} <span className="sr-only">bedrooms</span>
            </span>
          )}
          {bathrooms !== null && (
            <span className="flex items-center gap-1.5" title="Bathrooms">
              <BathIcon className="size-4" />
              {bathrooms} <span className="sr-only">bathrooms</span>
            </span>
          )}
          <span className="flex items-center gap-1.5" title="Area">
            <RulerIcon className="size-4" />
            {formatArea(area, areaUnit)}
          </span>
          <span className="ml-auto text-xs">{PROPERTY_TYPE_LABELS[type]}</span>
        </div>
      </div>
    </article>
  );
}
