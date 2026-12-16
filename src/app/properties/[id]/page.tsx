import {
  BadgeCheckIcon,
  BathIcon,
  BedDoubleIcon,
  CalendarIcon,
  CheckIcon,
  EyeIcon,
  HashIcon,
  HouseIcon,
  MapPinIcon,
  RulerIcon,
  TagIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { auth } from "@/auth";
import { LocationPreviewMap } from "@/components/map/location-preview-map";
import { FavoriteButton } from "@/components/property/favorite-button";
import { PropertyCard } from "@/components/property/property-card";
import { StatusBadge } from "@/components/property/status-badge";
import { AgentCard } from "@/components/property-detail/agent-card";
import { ImageGallery } from "@/components/property-detail/image-gallery";
import { InquiryForm } from "@/components/property-detail/inquiry-form";
import { NearbyPlaces, NearbyPlacesSkeleton } from "@/components/property-detail/nearby-places";
import { ReportDialog } from "@/components/property-detail/report-dialog";
import { ShareButton } from "@/components/property-detail/share-button";
import { ViewTracker } from "@/components/property-detail/view-tracker";
import { Badge } from "@/components/ui/badge";
import { PROPERTY_TYPE_LABELS, PURPOSE_LABELS, SITE_NAME, SITE_URL } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { DEFAULT_FILTERS, propertiesHref, toCity } from "@/lib/property-filters";
import {
  getPropertyDetail,
  getSimilarProperties,
  type PropertyDetail,
} from "@/lib/queries/properties";
import { propertyJsonLd, serializeJsonLd } from "@/lib/structured-data";
import { formatArea, formatPKR, formatPKRFull } from "@/lib/utils";

type PageProps = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Cloudinary can crop to the 1200×630 Open Graph size on the fly. */
function ogImageUrl(url: string): string {
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    return url.replace("/upload/", "/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/");
  }
  return url;
}

function summary(p: PropertyDetail): string {
  const parts = [
    `${PROPERTY_TYPE_LABELS[p.type]} ${PURPOSE_LABELS[p.purpose].toLowerCase()} in ${p.locality}, ${p.city}`,
    formatPKR(p.price) + (p.purpose === "RENT" ? "/month" : ""),
    formatArea(p.area, p.areaUnit),
    p.bedrooms !== null ? `${p.bedrooms} bed` : null,
    p.bathrooms !== null ? `${p.bathrooms} bath` : null,
  ].filter(Boolean);
  return parts.join(" · ");
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const property = await getPropertyDetail(id);

  if (!property || property.status !== "APPROVED") {
    return { title: "Property not found", robots: { index: false, follow: false } };
  }

  const title = `${property.title} — ${formatPKR(property.price)}`;
  const description = `${summary(property)}. ${property.description}`.slice(0, 160);
  const url = `/properties/${property.id}`;
  const images = property.images.slice(0, 1).map((image) => ({
    url: ogImageUrl(image.url),
    width: 1200,
    height: 630,
    alt: property.title,
  }));

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title,
      description,
      images,
    },
    twitter: {
      card: images.length > 0 ? "summary_large_image" : "summary",
      title,
      description,
      images: images.map((image) => image.url),
    },
  };
}

async function getViewer() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, phone: true, isBlocked: true },
  });
  // Blocked users are treated as logged out (no owner/admin preview, no inquiry form).
  if (!user || user.isBlocked) return null;
  return { id: user.id, role: user.role, phone: user.phone };
}

function toLocalPhone(phone: string | null | undefined): string {
  const match = phone ? /^\+92(3\d{9})$/.exec(phone) : null;
  return match ? `0${match[1]}` : (phone ?? "");
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate text-sm font-medium">{value}</dd>
      </div>
    </div>
  );
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [property, viewer] = await Promise.all([getPropertyDetail(id), getViewer()]);
  if (!property) notFound();

  const isOwner = viewer?.id === property.owner.id;
  const canManage = isOwner || viewer?.role === "ADMIN";
  // Pending / rejected / sold listings are only visible to their owner and admins.
  if (property.status !== "APPROVED" && !canManage) notFound();

  const isPublic = property.status === "APPROVED";
  const similar = isPublic ? await getSimilarProperties(property) : [];

  const path = `/properties/${property.id}`;
  const absoluteUrl = `${SITE_URL}${path}`;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(`${path}#inquiry`)}`;
  const priceSuffix = property.purpose === "RENT" ? " /month" : "";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-8">
      {isPublic && !isOwner && <ViewTracker propertyId={property.id} />}
      {isPublic && (
        <script
          type="application/ld+json"
          // Escaped by serializeJsonLd, so user text can't break out of the tag.
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(propertyJsonLd(property)) }}
        />
      )}

      {!isPublic && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <span>Preview — this listing isn&apos;t public. Current status:</span>
            <StatusBadge status={property.status} />
          </div>
        </div>
      )}

      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span>/</span>
        <Link
          href={propertiesHref({ ...DEFAULT_FILTERS, purpose: property.purpose })}
          className="hover:text-foreground"
        >
          {property.purpose === "SALE" ? "Buy" : "Rent"}
        </Link>
        <span>/</span>
        <Link
          href={propertiesHref({
            ...DEFAULT_FILTERS,
            purpose: property.purpose,
            city: toCity(property.city),
          })}
          className="hover:text-foreground"
        >
          {property.city}
        </Link>
        <span>/</span>
        <span className="line-clamp-1 text-foreground">{property.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <ImageGallery images={property.images} title={property.title} />

          <header className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {property.isFeatured && <Badge className="bg-amber-500 text-white">Featured</Badge>}
              <Badge variant="secondary">{PURPOSE_LABELS[property.purpose]}</Badge>
              <Badge variant="secondary">{PROPERTY_TYPE_LABELS[property.type]}</Badge>
              {property.isVerified && (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  <BadgeCheckIcon />
                  Verified listing
                </Badge>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{property.title}</h1>

            <p className="flex items-center gap-1.5 text-muted-foreground">
              <MapPinIcon className="size-4 shrink-0" />
              {property.address ? `${property.address}, ` : ""}
              {property.locality}, {property.city}
            </p>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-3xl font-bold text-primary">
                  {formatPKR(property.price)}
                  <span className="text-base font-normal text-muted-foreground">{priceSuffix}</span>
                </p>
                <p className="text-sm text-muted-foreground">{formatPKRFull(property.price)}</p>
              </div>
              <div className="flex items-center gap-1">
                {isPublic && (
                  <FavoriteButton
                    variant="button"
                    propertyId={property.id}
                    propertyTitle={property.title}
                  />
                )}
                <ShareButton url={absoluteUrl} title={property.title} />
                {isPublic && !isOwner && (
                  <ReportDialog
                    propertyId={property.id}
                    isLoggedIn={viewer !== null}
                    loginHref={`/login?callbackUrl=${encodeURIComponent(path)}`}
                  />
                )}
              </div>
            </div>
          </header>

          <section aria-labelledby="details-heading" className="space-y-4">
            <h2 id="details-heading" className="text-xl font-semibold">
              Key details
            </h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Detail icon={HouseIcon} label="Type" value={PROPERTY_TYPE_LABELS[property.type]} />
              <Detail icon={TagIcon} label="Purpose" value={PURPOSE_LABELS[property.purpose]} />
              <Detail icon={RulerIcon} label="Area" value={formatArea(property.area, property.areaUnit)} />
              {property.bedrooms !== null && (
                <Detail icon={BedDoubleIcon} label="Bedrooms" value={property.bedrooms} />
              )}
              {property.bathrooms !== null && (
                <Detail icon={BathIcon} label="Bathrooms" value={property.bathrooms} />
              )}
              <Detail icon={MapPinIcon} label="Location" value={`${property.locality}, ${property.city}`} />
              <Detail icon={CalendarIcon} label="Added" value={dateFormat.format(property.createdAt)} />
              <Detail icon={EyeIcon} label="Views" value={property.views.toLocaleString("en-PK")} />
              <Detail icon={HashIcon} label="Listing ID" value={property.id.slice(-8).toUpperCase()} />
            </dl>
          </section>

          <section aria-labelledby="description-heading" className="space-y-3">
            <h2 id="description-heading" className="text-xl font-semibold">
              Description
            </h2>
            <p className="leading-relaxed whitespace-pre-line text-foreground/90">{property.description}</p>
          </section>

          {property.features.length > 0 && (
            <section aria-labelledby="features-heading" className="space-y-3">
              <h2 id="features-heading" className="text-xl font-semibold">
                Features &amp; amenities
              </h2>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                {property.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <CheckIcon className="size-4 shrink-0 text-primary" />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {property.latitude !== null && property.longitude !== null && (
            <section aria-labelledby="location-heading" className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id="location-heading" className="text-xl font-semibold">
                    Location
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {property.address ? `${property.address}, ` : ""}
                    {property.locality}, {property.city}
                  </p>
                </div>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${property.latitude}&mlon=${property.longitude}#map=17/${property.latitude}/${property.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Open larger map
                </a>
              </div>
              {/* `isolate` keeps Leaflet's z-indexes below the sticky navbar. */}
              <div className="relative isolate h-60 overflow-hidden rounded-xl border bg-muted sm:h-72">
                <LocationPreviewMap
                  latitude={property.latitude}
                  longitude={property.longitude}
                  title={property.title}
                />
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold">Nearby places</h3>
                <Suspense fallback={<NearbyPlacesSkeleton />}>
                  <NearbyPlaces latitude={property.latitude} longitude={property.longitude} />
                </Suspense>
              </div>
            </section>
          )}

          <section
            id="inquiry"
            aria-labelledby="inquiry-heading"
            className="scroll-mt-24 space-y-4 rounded-xl border bg-card p-5 shadow-xs"
          >
            <div>
              <h2 id="inquiry-heading" className="text-xl font-semibold">
                Contact the agent
              </h2>
              <p className="text-sm text-muted-foreground">
                Ask a question or request a visit — {property.owner.name} will get your details.
              </p>
            </div>
            {!isPublic ? (
              <p className="text-sm text-muted-foreground">Inquiries open once the listing is approved.</p>
            ) : !viewer ? (
              <InquiryForm state="guest" loginHref={loginHref} />
            ) : isOwner ? (
              <InquiryForm state="owner" />
            ) : (
              <InquiryForm
                state="ready"
                propertyId={property.id}
                propertyTitle={property.title}
                defaultPhone={toLocalPhone(viewer.phone)}
              />
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <AgentCard
            agent={property.owner}
            whatsappText={`Hi, I saw your listing "${property.title}" on ${SITE_NAME}: ${absoluteUrl}`}
            requestVisitHref={viewer ? "#inquiry" : loginHref}
          />
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar-heading" className="mt-14 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <h2 id="similar-heading" className="text-xl font-semibold sm:text-2xl">
              Similar properties
            </h2>
            <Link
              href={propertiesHref({
                ...DEFAULT_FILTERS,
                purpose: property.purpose,
                type: property.type,
                city: toCity(property.city),
              })}
              className="text-sm font-medium text-primary hover:underline"
            >
              View more
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
