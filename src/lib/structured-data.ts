import type { AreaUnit, PropertyType } from "@prisma/client";

import { AREA_UNIT_OPTIONS, PROPERTY_TYPE_LABELS, SITE_NAME, SITE_URL } from "@/lib/constants";
import type { PropertyDetail } from "@/lib/queries/properties";

/**
 * schema.org JSON-LD for search engines (https://schema.org/RealEstateListing).
 * Rendered with <JsonLd /> on public property pages only.
 */

type JsonLdObject = { "@context"?: string; "@type": string; [key: string]: unknown };

/** What is being listed, in schema.org terms. */
const ACCOMMODATION_TYPE: Record<PropertyType, string> = {
  HOUSE: "SingleFamilyResidence",
  FLAT: "Apartment",
  FARMHOUSE: "House",
  COMMERCIAL: "Place",
  PLOT: "Place",
};

/** UN/CEFACT codes where one exists; Marla / Kanal only have a text label. */
const AREA_UNIT_CODE: Partial<Record<AreaUnit, string>> = {
  SQFT: "FTK",
  SQYD: "YDK",
};

function floorSize(area: number, unit: AreaUnit) {
  const code = AREA_UNIT_CODE[unit];
  return {
    "@type": "QuantitativeValue",
    value: area,
    ...(code ? { unitCode: code } : {}),
    unitText: AREA_UNIT_OPTIONS.find((option) => option.value === unit)?.label ?? unit,
  };
}

export function propertyJsonLd(property: PropertyDetail): JsonLdObject[] {
  const url = `${SITE_URL}/properties/${property.id}`;
  const isRent = property.purpose === "RENT";

  const address = {
    "@type": "PostalAddress",
    ...(property.address ? { streetAddress: property.address } : {}),
    addressLocality: `${property.locality}, ${property.city}`,
    addressRegion: property.city,
    addressCountry: "PK",
  };

  const item: JsonLdObject = {
    "@type": ACCOMMODATION_TYPE[property.type],
    name: `${PROPERTY_TYPE_LABELS[property.type]} in ${property.locality}, ${property.city}`,
    address,
    ...(property.type !== "PLOT" && property.type !== "COMMERCIAL"
      ? { floorSize: floorSize(property.area, property.areaUnit) }
      : {
          // Plots / commercial units are a Place, which has no floorSize property.
          additionalProperty: { ...floorSize(property.area, property.areaUnit), "@type": "PropertyValue", name: "Area" },
        }),
    ...(property.bedrooms !== null ? { numberOfBedrooms: property.bedrooms } : {}),
    ...(property.bathrooms !== null ? { numberOfBathroomsTotal: property.bathrooms } : {}),
    ...(property.features.length > 0
      ? {
          amenityFeature: property.features.map((name) => ({
            "@type": "LocationFeatureSpecification",
            name,
            value: true,
          })),
        }
      : {}),
    ...(property.latitude !== null && property.longitude !== null
      ? { geo: { "@type": "GeoCoordinates", latitude: property.latitude, longitude: property.longitude } }
      : {}),
  };

  const listing: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "@id": url,
    url,
    name: property.title,
    description: property.description.slice(0, 5000),
    datePosted: property.createdAt.toISOString(),
    dateModified: property.updatedAt.toISOString(),
    image: property.images.map((image) => image.url),
    about: item,
    offers: {
      "@type": "Offer",
      url,
      price: property.price,
      priceCurrency: "PKR",
      availability: "https://schema.org/InStock",
      businessFunction: isRent
        ? "http://purl.org/goodrelations/v1#LeaseOut"
        : "http://purl.org/goodrelations/v1#Sell",
      ...(isRent
        ? {
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: property.price,
              priceCurrency: "PKR",
              unitCode: "MON",
              unitText: "month",
            },
          }
        : {}),
      seller: {
        "@type": "RealEstateAgent",
        name: property.owner.agencyName ?? property.owner.name,
        ...(property.owner.profileHref ? { url: `${SITE_URL}${property.owner.profileHref}` } : {}),
      },
    },
  };

  const breadcrumbs: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: isRent ? "Rent" : "Buy", item: `${SITE_URL}/properties?purpose=${property.purpose}` },
      { "@type": "ListItem", position: 3, name: property.title, item: url },
    ],
  };

  return [listing, breadcrumbs];
}

/**
 * Serializes JSON-LD for a <script> tag. `<` is escaped so text written by users
 * (titles, descriptions) can never close the script element early.
 */
export function serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    // U+2028 / U+2029 are valid in JSON but end a line in older JS parsers.
    .replaceAll(String.fromCharCode(0x2028), "\\u2028")
    .replaceAll(String.fromCharCode(0x2029), "\\u2029");
}
