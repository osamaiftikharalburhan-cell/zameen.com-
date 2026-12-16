import type { InquiryStatus, Prisma } from "@prisma/client";
import { CalendarIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  AdminTable,
  AdminTableHead,
  EmptyRow,
  FilterTabs,
  readPage,
  readParam,
  SimplePagination,
  Td,
  Th,
} from "@/components/admin/admin-table";
import { LeadNotesDialog, LeadStatusSelect } from "@/components/dashboard/lead-controls";
import { Button } from "@/components/ui/button";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { SITE_NAME } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatLocalPhone, telHref, whatsappHref } from "@/lib/phone";
import { formatVisitDate } from "@/lib/validations/inquiry";
import { INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/lib/validations/lead";

export const metadata: Metadata = { title: "Leads" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 25;
type StatusFilter = InquiryStatus | "ALL";

const receivedFormat = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function href(params: { status: StatusFilter; q?: string; property?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (params.status !== "ALL") search.set("status", params.status);
  if (params.property) search.set("property", params.property);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/dashboard/leads?${query}` : "/dashboard/leads";
}

export default async function LeadsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageRole(LISTING_ROLES, "/dashboard/leads");

  const params = await searchParams;
  const rawStatus = readParam(params.status)?.toUpperCase();
  const status: StatusFilter = INQUIRY_STATUSES.includes(rawStatus as InquiryStatus)
    ? (rawStatus as InquiryStatus)
    : "ALL";
  const q = readParam(params.q);
  const propertyId = readParam(params.property);
  const page = readPage(params.page);

  // Ownership is part of every query: an agent only ever sees inquiries on their own listings.
  const own: Prisma.InquiryWhereInput = { property: { ownerId: user.id } };
  const where: Prisma.InquiryWhereInput = {
    AND: [
      own,
      status !== "ALL" ? { status } : {},
      propertyId ? { propertyId } : {},
      q
        ? {
            OR: [
              { buyer: { name: { contains: q, mode: "insensitive" } } },
              { buyer: { email: { contains: q, mode: "insensitive" } } },
              { phone: { contains: q.replace(/[\s-]/g, "").replace(/^0/, "") } },
              { message: { contains: q, mode: "insensitive" } },
              { notes: { contains: q, mode: "insensitive" } },
              { property: { title: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {},
    ],
  };

  const [total, statusCounts, properties, leads] = await Promise.all([
    prisma.inquiry.count({ where }),
    prisma.inquiry.groupBy({ by: ["status"], where: own, _count: { _all: true } }),
    prisma.property.findMany({
      where: { ownerId: user.id, inquiries: { some: {} } },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true },
    }),
    prisma.inquiry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        message: true,
        phone: true,
        status: true,
        visitDate: true,
        notes: true,
        createdAt: true,
        buyer: { select: { name: true, email: true } },
        property: { select: { id: true, title: true, locality: true, city: true } },
      },
    }),
  ]);

  const countFor = (s: StatusFilter) =>
    s === "ALL"
      ? statusCounts.reduce((sum, c) => sum + c._count._all, 0)
      : (statusCounts.find((c) => c.status === s)?._count._all ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(q || propertyId || status !== "ALL");

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          options={(["ALL", ...INQUIRY_STATUSES] as StatusFilter[]).map((s) => ({
            href: href({ status: s, q, property: propertyId }),
            label: s === "ALL" ? "All" : INQUIRY_STATUS_LABELS[s],
            active: s === status,
            count: countFor(s),
          }))}
        />

        {/* Plain GET form: filters live in the URL and work without JavaScript. */}
        <form method="get" role="search" className="flex flex-col gap-2 sm:flex-row">
          {status !== "ALL" && <input type="hidden" name="status" value={status} />}
          <select
            name="property"
            defaultValue={propertyId ?? ""}
            aria-label="Filter by property"
            className="h-9 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:max-w-56 dark:bg-input/30"
          >
            <option value="">All properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search name, phone, message…"
            aria-label="Search leads"
            className="h-9 min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-60 dark:bg-input/30"
          />
          <Button type="submit" variant="outline">
            Apply
          </Button>
        </form>
      </div>

      <AdminTable minWidth={1080}>
        <AdminTableHead>
          <Th>Buyer</Th>
          <Th>Property</Th>
          <Th>Message</Th>
          <Th>Visit</Th>
          <Th>Received</Th>
          <Th>Status</Th>
          <Th>Notes</Th>
          <Th className="text-right">Contact</Th>
        </AdminTableHead>
        <tbody className="divide-y">
          {leads.length === 0 ? (
            <EmptyRow colSpan={8}>
              {filtered ? (
                <>
                  No leads match these filters.{" "}
                  <Link href="/dashboard/leads" className="font-medium text-primary hover:underline">
                    Clear filters
                  </Link>
                </>
              ) : (
                "No inquiries yet. When buyers contact you about a listing, they'll show up here."
              )}
            </EmptyRow>
          ) : (
            leads.map((lead) => {
              const whatsappText = `Assalam-o-Alaikum ${lead.buyer.name}, this is about your inquiry on ${SITE_NAME} for "${lead.property.title}".`;
              return (
                <tr key={lead.id} className="align-top transition-colors hover:bg-muted/30">
                  <Td>
                    <p className="font-medium">{lead.buyer.name}</p>
                    <p className="text-xs whitespace-nowrap text-muted-foreground">{formatLocalPhone(lead.phone)}</p>
                    <p className="max-w-44 truncate text-xs text-muted-foreground">{lead.buyer.email}</p>
                  </Td>
                  <Td>
                    <Link
                      href={`/properties/${lead.property.id}`}
                      className="line-clamp-2 max-w-48 font-medium hover:text-primary hover:underline"
                    >
                      {lead.property.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {lead.property.locality}, {lead.property.city}
                    </p>
                  </Td>
                  <Td className="max-w-xs">
                    <p className="line-clamp-4 whitespace-pre-line text-muted-foreground" title={lead.message}>
                      {lead.message}
                    </p>
                  </Td>
                  <Td className="whitespace-nowrap">
                    {lead.visitDate ? (
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="size-3.5 text-primary" />
                        {formatVisitDate(lead.visitDate)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-muted-foreground">{receivedFormat.format(lead.createdAt)}</Td>
                  <Td>
                    <LeadStatusSelect inquiryId={lead.id} status={lead.status} buyerName={lead.buyer.name} />
                  </Td>
                  <Td>
                    <LeadNotesDialog inquiryId={lead.id} notes={lead.notes} buyerName={lead.buyer.name} />
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <a href={telHref(lead.phone)} aria-label={`Call ${lead.buyer.name}`}>
                          <PhoneIcon />
                          Call
                        </a>
                      </Button>
                      <Button asChild size="sm" className="bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                        <a
                          href={whatsappHref(lead.phone, whatsappText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${lead.buyer.name}`}
                        >
                          <MessageCircleIcon />
                          WhatsApp
                        </a>
                      </Button>
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </AdminTable>

      <SimplePagination
        page={page}
        totalPages={totalPages}
        hrefFor={(n) => href({ status, q, property: propertyId, page: n })}
      />
    </div>
  );
}
