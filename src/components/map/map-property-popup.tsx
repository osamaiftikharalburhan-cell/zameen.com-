import { BathIcon, BedDoubleIcon, HouseIcon, MapPinIcon, RulerIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { PropertyCardData } from "@/lib/queries/properties";
import { formatArea, formatPrice } from "@/lib/utils";

/** Mini property card shown inside a map marker's popup. */
export function MapPropertyPopup({ property }: { property: PropertyCardData }) {
  const { id, title, purpose, price, area, areaUnit, bedrooms, bathrooms, city, locality, imageUrl } =
    property;
  const href = `/properties/${id}`;

  return (
    <div className="w-60 font-sans text-sm text-card-foreground">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        {imageUrl ? (
          <Image src={imageUrl} alt={title} fill sizes="240px" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <HouseIcon className="size-8" />
          </div>
        )}
      </div>

      <div className="space-y-1.5 p-3">
        <p className="text-base font-bold text-primary">
          <span className="mr-1 text-xs font-medium text-muted-foreground">PKR</span>
          {formatPrice(price)}
          {purpose === "RENT" && <span className="text-xs font-normal text-muted-foreground"> /month</span>}
        </p>
        <p className="line-clamp-2 leading-snug font-semibold">{title}</p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPinIcon className="size-3.5 shrink-0" />
          <span className="line-clamp-1">
            {locality}, {city}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {bedrooms !== null && (
            <span className="flex items-center gap-1">
              <BedDoubleIcon className="size-3.5" />
              {bedrooms} {bedrooms === 1 ? "bed" : "beds"}
            </span>
          )}
          {bathrooms !== null && (
            <span className="flex items-center gap-1">
              <BathIcon className="size-3.5" />
              {bathrooms} {bathrooms === 1 ? "bath" : "baths"}
            </span>
          )}
          <span className="flex items-center gap-1">
            <RulerIcon className="size-3.5" />
            {formatArea(area, areaUnit)}
          </span>
        </div>
        {/* `!` beats Leaflet's `.leaflet-container a` link colour. */}
        <Link
          href={href}
          className="mt-1 flex h-8 w-full items-center justify-center rounded-md bg-primary text-xs font-medium text-primary-foreground! no-underline transition-colors hover:bg-primary/90"
        >
          View details
        </Link>
      </div>
    </div>
  );
}
