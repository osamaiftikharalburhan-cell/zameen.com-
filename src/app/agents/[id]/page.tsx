import { BadgeCheckIcon, Building2Icon, HouseIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { PropertyCard } from "@/components/property/property-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatLocalPhone, telHref, whatsappHref } from "@/lib/phone";
import { getAgentListings } from "@/lib/queries/properties";

type PageProps = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

const memberSince = new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric" });

/** Public profile data. Only agents who aren't blocked have a public page. Shared by metadata + page. */
const getAgent = cache(async (id: string) => {
  if (!/^[a-z0-9]{1,40}$/i.test(id)) return null;
  const agent = await prisma.user.findFirst({
    where: { id, role: "AGENT", isBlocked: false },
    // Public fields only — never email or other private data.
    select: {
      id: true,
      name: true,
      phone: true,
      isVerified: true,
      createdAt: true,
      agency: { select: { name: true, description: true, phone: true, logo: true } },
    },
  });
  return agent;
});

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const agent = await getAgent((await params).id);
  if (!agent) return { title: "Agent not found", robots: { index: false } };

  const title = agent.agency ? `${agent.name} — ${agent.agency.name}` : agent.name;
  const description =
    agent.agency?.description?.slice(0, 160) ??
    `Properties for sale and rent listed by ${agent.name} on ${SITE_NAME}.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/agents/${agent.id}` },
    openGraph: {
      siteName: SITE_NAME,
      title,
      description,
      url: `${SITE_URL}/agents/${agent.id}`,
      images: agent.agency?.logo ? [agent.agency.logo] : [],
    },
  };
}

export default async function AgentProfilePage({ params }: PageProps) {
  const agent = await getAgent((await params).id);
  if (!agent) notFound();

  const listings = await getAgentListings(agent.id);
  // The agency's office number first, then the agent's own.
  const phone = agent.agency?.phone ?? agent.phone;
  const forSale = listings.filter((p) => p.purpose === "SALE").length;
  const forRent = listings.length - forSale;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Agents</span>
        <span className="mx-2">/</span>
        <span className="text-foreground">{agent.name}</span>
      </nav>

      <section className="mb-10 rounded-xl border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-col items-center gap-4">
            {agent.agency?.logo ? (
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border bg-white">
                <Image src={agent.agency.logo} alt={`${agent.agency.name} logo`} fill sizes="80px" className="object-contain p-1" />
              </div>
            ) : (
              <span
                aria-hidden
                className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-primary text-2xl font-semibold text-primary-foreground"
              >
                {initials(agent.name)}
              </span>
            )}
            <div className="min-w-0 space-y-1">
              <h1 className="flex flex-wrap items-center justify-center gap-2 text-2xl font-bold tracking-tight">
                {agent.name}
                {agent.isVerified && (
                  <Badge variant="outline" className="border-primary/30 text-primary">
                    <BadgeCheckIcon />
                    Verified agent
                  </Badge>
                )}
              </h1>
              {agent.agency && (
                <p className="flex items-center justify-center gap-1.5 text-muted-foreground">
                  <Building2Icon className="size-4 shrink-0" />
                  {agent.agency.name}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                Member since {memberSince.format(agent.createdAt)} · {listings.length} active{" "}
                {listings.length === 1 ? "listing" : "listings"}
                {listings.length > 0 && ` (${forSale} for sale, ${forRent} for rent)`}
              </p>
            </div>
          </div>

          {phone && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild>
                <a href={telHref(phone)} aria-label={`Call ${agent.name} on ${formatLocalPhone(phone)}`}>
                  <PhoneIcon />
                  Call {formatLocalPhone(phone)}
                </a>
              </Button>
              <Button asChild className="bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                <a
                  href={whatsappHref(phone, `Hi ${agent.name}, I found your profile on ${SITE_NAME}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircleIcon />
                  WhatsApp
                </a>
              </Button>
            </div>
          )}
        </div>

        {agent.agency?.description && (
          <div className="mt-6 border-t pt-5 text-center">
            <h2 className="mb-2 font-semibold">About {agent.agency.name}</h2>
            <p className="mx-auto max-w-3xl leading-relaxed whitespace-pre-line text-foreground/90">{agent.agency.description}</p>
          </div>
        )}
      </section>

      <section aria-labelledby="listings-heading" className="space-y-5">
        <h2 id="listings-heading" className="text-center text-xl font-semibold sm:text-2xl">
          Listings by {agent.name}
        </h2>
        {listings.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-16 text-center">
            <HouseIcon className="size-8 text-muted-foreground" />
            <p className="text-muted-foreground">This agent has no active listings right now.</p>
            <Button asChild variant="outline">
              <Link href="/properties">Browse all properties</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listings.map((property, i) => (
              <PropertyCard key={property.id} property={property} priority={i < 4} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
