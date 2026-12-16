import type { Prisma, PropertyStatus } from "@prisma/client";
import { BathIcon, BedDoubleIcon, ExternalLinkIcon, HouseIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  AdminTable,
  AdminTableHead,
  EmptyRow,
  FilterTabs,
  readPage,
  readParam,
  SearchForm,
  SimplePagination,
  Td,
  Th,
} from "@/components/admin/admin-table";
import { ApproveButton, RejectDialog } from "@/components/admin/property-moderation";
import { VerifiedToggle } from "@/components/admin/verified-toggle";
import { StatusBadge } from "@/components/property/status-badge";
import { Button } from "@/components/ui/button";
import { requirePageRole } from "@/lib/auth-guard";
import { PROPERTY_TYPE_LABELS, PURPOSE_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatArea, formatPKR } from "@/lib/utils";

export const metadata = { title: "Listings" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 20;
const STATUS_FILTERS = ["PENDING", "APPROVED", "REJECTED", "SOLD", "ALL"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];
const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  PENDING: "Pending",
  APPROVED: "Live",
  REJECTED: "Rejected",
  SOLD: "Sold",
  ALL: "All",
};

const dateFormat = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

function href(params: { status: StatusFilter; q?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (params.status !== "PENDING") search.set("status", params.status);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/admin/properties?${query}` : "/admin/properties";
}

export default async function AdminPropertiesPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePageRole(["ADMIN"], "/admin/properties");

  const params = await searchParams;
  const rawStatus = readParam(params.status)?.toUpperCase();
  const status: StatusFilter = STATUS_FILTERS.includes(rawStatus as StatusFilter)
    ? (rawStatus as StatusFilter)
    : "PENDING";
  const q = readParam(params.q);
  const page = readPage(params.page);

  const where: Prisma.PropertyWhereInput = {
    ...(status !== "ALL" ? { status: status as PropertyStatus } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { locality: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
            { owner: { name: { contains: q, mode: "insensitive" } } },
            { owner: { email: { contains: q, mode: "insensitive" } } },
            { id: q },
          ],
        }
      : {}),
  };

  const [total, counts, properties] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.property.findMany({
      where,
      // The review queue is first-come, first-served; other views show newest first.
      orderBy: status === "PENDING" ? [{ createdAt: "asc" }, { id: "asc" }] : [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        purpose: true,
        type: true,
        price: true,
        area: true,
        areaUnit: true,
        bedrooms: true,
        bathrooms: true,
        city: true,
        locality: true,
        status: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
        images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
        _count: { select: { images: true, reports: { where: { status: "OPEN" } } } },
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            isVerified: true,
            isBlocked: true,
            agency: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const countFor = (s: StatusFilter) =>
    s === "ALL"
      ? counts.reduce((sum, c) => sum + c._count._all, 0)
      : (counts.find((c) => c.status === s)?._count._all ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterTabs
          options={STATUS_FILTERS.map((s) => ({
            href: href({ status: s, q }),
            label: STATUS_FILTER_LABELS[s],
            active: s === status,
            count: countFor(s),
          }))}
        />
        <SearchForm
          placeholder="Search title, area, owner…"
          defaultValue={q}
          hidden={{ status: status !== "PENDING" ? status : undefined }}
        />
      </div>

      <AdminTable minWidth={1040}>
        <AdminTableHead>
          <Th>Property</Th>
          <Th>Owner</Th>
          <Th>Status</Th>
          <Th>{status === "PENDING" ? "Submitted" : "Updated"}</Th>
          <Th>Badge</Th>
          <Th className="text-right">
            <span className="sr-only">Actions</span>
          </Th>
        </AdminTableHead>
        <tbody className="divide-y">
          {properties.length === 0 ? (
            <EmptyRow colSpan={6}>
              {q
                ? "No listings match your search."
                : status === "PENDING"
                  ? "No listings waiting for review. 🎉"
                  : "No listings here."}
            </EmptyRow>
          ) : (
            properties.map((p) => {
              const cover = p.images[0]?.url;
              return (
                <tr key={p.id} className="transition-colors hover:bg-muted/30">
                  <Td>
                    <div className="flex items-start gap-3">
                      <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                        {cover ? (
                          <Image src={cover} alt="" fill sizes="96px" className="object-cover" />
                        ) : (
                          <HouseIcon className="m-auto mt-5 size-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="max-w-sm truncate font-medium">{p.title}</p>
                        <p className="text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">{formatPKR(Number(p.price))}</span>
                          {p.purpose === "RENT" && " /month"} · {PURPOSE_LABELS[p.purpose]} ·{" "}
                          {PROPERTY_TYPE_LABELS[p.type]}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          <span>{formatArea(p.area, p.areaUnit)}</span>
                          {p.bedrooms !== null && (
                            <span className="flex items-center gap-0.5">
                              <BedDoubleIcon className="size-3" />
                              {p.bedrooms}
                            </span>
                          )}
                          {p.bathrooms !== null && (
                            <span className="flex items-center gap-0.5">
                              <BathIcon className="size-3" />
                              {p.bathrooms}
                            </span>
                          )}
                          <span>
                            {p.locality}, {p.city}
                          </span>
                          <span>· {p._count.images} photos</span>
                        </p>
                        {p._count.reports > 0 && (
                          <Link href="/admin/reports" className="text-xs font-medium text-destructive hover:underline">
                            {p._count.reports} open {p._count.reports === 1 ? "report" : "reports"}
                          </Link>
                        )}
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <p className="font-medium">{p.owner.name}</p>
                    <p className="text-xs text-muted-foreground">{p.owner.agency?.name ?? p.owner.email}</p>
                    {p.owner.phone && <p className="text-xs text-muted-foreground">{p.owner.phone}</p>}
                    <div className="mt-1 flex flex-wrap gap-1">
                      <VerifiedToggle target="user" id={p.owner.id} verified={p.owner.isVerified} label={p.owner.name} />
                      {p.owner.isBlocked && <span className="text-xs font-medium text-destructive">Blocked</span>}
                    </div>
                  </Td>
                  <Td>
                    <StatusBadge status={p.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-muted-foreground">
                    {dateFormat.format(status === "PENDING" ? p.createdAt : p.updatedAt)}
                  </Td>
                  <Td>
                    <VerifiedToggle target="property" id={p.id} verified={p.isVerified} label={p.title} />
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1.5">
                      {(p.status === "PENDING" || p.status === "REJECTED") && <ApproveButton propertyId={p.id} />}
                      {(p.status === "PENDING" || p.status === "APPROVED") && (
                        <RejectDialog propertyId={p.id} title={p.title} />
                      )}
                      {/* Admins can preview any status on the detail page. */}
                      <Button asChild variant="ghost" size="icon-sm" aria-label={`Open ${p.title}`}>
                        <Link href={`/properties/${p.id}`} target="_blank">
                          <ExternalLinkIcon />
                        </Link>
                      </Button>
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </AdminTable>

      <SimplePagination page={page} totalPages={totalPages} hrefFor={(n) => href({ status, q, page: n })} />
    </div>
  );
}
