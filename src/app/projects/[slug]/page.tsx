import { Building2Icon, CheckIcon, MapPinIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LocationPreviewMap } from "@/components/map/location-preview-map";
import { ProjectInquiryForm } from "@/components/projects/project-inquiry-form";
import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { ImageGallery } from "@/components/property-detail/image-gallery";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth-guard";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getProjectBySlug } from "@/lib/queries/projects";
import { formatPKR, formatPKRFull } from "@/lib/utils";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const project = await getProjectBySlug((await params).slug);
  if (!project) return { title: "Project not found", robots: { index: false } };

  const title = `${project.name}, ${project.city}`;
  const description = project.description.replace(/\s+/g, " ").slice(0, 160);
  const url = `${SITE_URL}/projects/${project.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url, images: [project.coverImage] },
  };
}

/** The visitor's saved phone in local format, to pre-fill the form. */
async function getDefaultPhone(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true } });
  return user?.phone?.replace(/^\+92/, "0") ?? "";
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const [project, user] = await Promise.all([getProjectBySlug((await params).slug), getCurrentUser()]);
  if (!project) notFound();

  const defaultPhone = user ? await getDefaultPhone(user.id) : "";
  const loginHref = `/login?callbackUrl=${encodeURIComponent(`/projects/${project.slug}#inquiry`)}`;
  // Cover first; skips duplicates in case the cover was also added to the gallery.
  const photos = [...new Set([project.coverImage, ...project.images])].map((url) => ({ id: url, url }));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span>/</span>
        <Link href="/projects" className="hover:text-foreground">
          Projects
        </Link>
        <span>/</span>
        <span className="line-clamp-1 text-foreground">{project.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <ImageGallery images={photos} title={project.name} />

          <header className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <ProjectStatusBadge status={project.status} />
              {project.isFeatured && <Badge className="bg-amber-500 text-white">Featured</Badge>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{project.name}</h1>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <MapPinIcon className="size-4 shrink-0" />
                {project.city}
              </p>
              <p className="flex items-center gap-1.5">
                <Building2Icon className="size-4 shrink-0" />
                By {project.developerName}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Starting from</p>
              <p className="text-3xl font-bold text-primary">{formatPKR(project.startingPrice)}</p>
              <p className="text-sm text-muted-foreground">{formatPKRFull(project.startingPrice)}</p>
            </div>
          </header>

          <section aria-labelledby="description-heading" className="space-y-3">
            <h2 id="description-heading" className="text-xl font-semibold">
              About the project
            </h2>
            <p className="leading-relaxed whitespace-pre-line text-foreground/90">{project.description}</p>
          </section>

          {project.amenities.length > 0 && (
            <section aria-labelledby="amenities-heading" className="space-y-3">
              <h2 id="amenities-heading" className="text-xl font-semibold">
                Amenities
              </h2>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                {project.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-2 text-sm">
                    <CheckIcon className="size-4 shrink-0 text-primary" />
                    {amenity}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.paymentPlan && (
            <section aria-labelledby="payment-heading" className="space-y-3">
              <h2 id="payment-heading" className="text-xl font-semibold">
                Payment plan
              </h2>
              <p className="rounded-xl border bg-muted/40 p-5 leading-relaxed whitespace-pre-line">
                {project.paymentPlan}
              </p>
            </section>
          )}

          <section aria-labelledby="location-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="location-heading" className="text-xl font-semibold">
                Location
              </h2>
              <a
                href={`https://www.openstreetmap.org/?mlat=${project.latitude}&mlon=${project.longitude}#map=15/${project.latitude}/${project.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-primary hover:underline"
              >
                Open larger map
              </a>
            </div>
            {/* `isolate` keeps Leaflet's z-indexes below the sticky navbar. */}
            <div className="relative isolate h-60 overflow-hidden rounded-xl border bg-muted sm:h-80">
              <LocationPreviewMap latitude={project.latitude} longitude={project.longitude} title={project.name} />
            </div>
          </section>
        </div>

        <aside>
          <section
            id="inquiry"
            aria-labelledby="inquiry-heading"
            className="scroll-mt-24 space-y-4 rounded-xl border bg-card p-5 shadow-xs lg:sticky lg:top-20"
          >
            <div className="space-y-1">
              <h2 id="inquiry-heading" className="text-xl font-semibold">
                Contact developer
              </h2>
              <p className="text-sm text-muted-foreground">
                Ask about prices, availability or a site visit. Our team passes your message to{" "}
                {project.developerName}.
              </p>
            </div>
            <ProjectInquiryForm
              projectId={project.id}
              projectName={project.name}
              defaultPhone={defaultPhone}
              loginHref={user ? null : loginHref}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
