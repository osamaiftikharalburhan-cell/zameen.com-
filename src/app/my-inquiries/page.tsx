import type { InquiryStatus } from "@prisma/client";
import { CalendarIcon, HouseIcon, MessageCircleIcon, MessageSquareIcon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { readPage, SimplePagination } from "@/components/admin/admin-table";
import { InquiryStatusBadge } from "@/components/dashboard/inquiry-status-badge";
import { StatusBadge } from "@/components/property/status-badge";
import { Button } from "@/components/ui/button";
import { requirePageRole } from "@/lib/auth-guard";
import { SITE_NAME } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatLocalPhone, telHref, whatsappHref } from "@/lib/phone";
import { formatPKR } from "@/lib/utils";
import { formatVisitDate } from "@/lib/validations/inquiry";

export const metadata: Metadata = {
  title: "My inquiries",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 20;

/** What each status means from the buyer's side. */
const BUYER_STATUS: Record<InquiryStatus, { label: string; hint: string }> = {
  NEW: { label: "Sent", hint: "The agent hasn't replied yet." },
  CONTACTED: { label: "In contact", hint: "The agent has been in touch with you." },
  CLOSED: { label: "Closed", hint: "The agent has closed this inquiry." },
};

const sentFormat = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default async function MyInquiriesPage({ searchParams }: { searchParams: SearchParams }) {
  // Any role can send inquiries; this page only ever shows the signed-in user's own.
  const user = await requirePageRole(["BUYER", "AGENT", "ADMIN"], "/my-inquiries");
  const page = readPage((await searchParams).page);

  const [total, inquiries] = await Promise.all([
    prisma.inquiry.count({ where: { buyerId: user.id } }),
    prisma.inquiry.findMany({
      where: { buyerId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      // Agent notes are deliberately not selected: they're private to the agent.
      select: {
        id: true,
        message: true,
        status: true,
        visitDate: true,
        createdAt: true,
        property: {
          select: {
            id: true,
            title: true,
            price: true,
            purpose: true,
            status: true,
            locality: true,
            city: true,
            images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
            owner: { select: { id: true, name: true, phone: true, role: true, agency: { select: { name: true } } } },
          },
        },
      },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">My inquiries</h1>
        <p className="text-sm text-muted-foreground">
          {total > 0
            ? `${total} ${total === 1 ? "inquiry" : "inquiries"} sent to agents`
            : "Messages you send to agents will appear here."}
        </p>
      </div>

      {inquiries.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-16 text-center">
          <MessageSquareIcon className="size-8 text-muted-foreground" />
          <p className="max-w-md text-muted-foreground">
            You haven&apos;t contacted any agents yet. Open a listing and use &ldquo;Contact the agent&rdquo; to ask
            a question or request a visit.
          </p>
          <Button asChild>
            <Link href="/properties">Browse properties</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-4">
          {inquiries.map((inquiry) => {
            const { property } = inquiry;
            const cover = property.images[0]?.url;
            const status = BUYER_STATUS[inquiry.status];
            const isPublic = property.status === "APPROVED";
            const agentPhone = property.owner.phone;
            return (
              <li key={inquiry.id} className="rounded-xl border bg-card p-4 shadow-xs">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:w-40">
                    {cover ? (
                      <Image src={cover} alt="" fill sizes="(min-width: 640px) 160px, 100vw" className="object-cover" />
                    ) : (
                      <HouseIcon className="absolute inset-0 m-auto size-8 text-muted-foreground" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        {isPublic ? (
                          <Link href={`/properties/${property.id}`} className="font-semibold hover:text-primary hover:underline">
                            {property.title}
                          </Link>
                        ) : (
                          <p className="font-semibold">{property.title}</p>
                        )}
                        <p className="text-sm text-muted-foreground">
                          {formatPKR(Number(property.price))}
                          {property.purpose === "RENT" && " /month"} · {property.locality}, {property.city}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <InquiryStatusBadge status={inquiry.status} label={status.label} />
                        {!isPublic && <StatusBadge status={property.status} />}
                      </div>
                    </div>

                    <p className="line-clamp-3 text-sm whitespace-pre-line">{inquiry.message}</p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Sent {sentFormat.format(inquiry.createdAt)}</span>
                      {inquiry.visitDate && (
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="size-3.5" />
                          Visit requested for {formatVisitDate(inquiry.visitDate)}
                        </span>
                      )}
                      <span>{status.hint}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                      <p className="text-sm">
                        Agent:{" "}
                        {property.owner.role === "AGENT" ? (
                          <Link href={`/agents/${property.owner.id}`} className="font-medium hover:text-primary hover:underline">
                            {property.owner.name}
                          </Link>
                        ) : (
                          <span className="font-medium">{property.owner.name}</span>
                        )}
                        {property.owner.agency && (
                          <span className="text-muted-foreground"> · {property.owner.agency.name}</span>
                        )}
                        {agentPhone && <span className="text-muted-foreground"> · {formatLocalPhone(agentPhone)}</span>}
                      </p>
                      {agentPhone && inquiry.status !== "CLOSED" && (
                        <div className="flex gap-1.5">
                          <Button asChild size="sm" variant="outline">
                            <a href={telHref(agentPhone)} aria-label={`Call ${property.owner.name}`}>
                              <PhoneIcon />
                              Call
                            </a>
                          </Button>
                          <Button asChild size="sm" className="bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                            <a
                              href={whatsappHref(agentPhone, `Hi, I sent you an inquiry on ${SITE_NAME} about "${property.title}".`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp ${property.owner.name}`}
                            >
                              <MessageCircleIcon />
                              WhatsApp
                            </a>
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4">
        <SimplePagination page={page} totalPages={totalPages} hrefFor={(n) => (n > 1 ? `/my-inquiries?page=${n}` : "/my-inquiries")} />
      </div>
    </div>
  );
}
