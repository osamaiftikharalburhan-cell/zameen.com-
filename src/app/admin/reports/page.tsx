import type { Prisma, ReportStatus } from "@prisma/client";
import { ExternalLinkIcon, FlagIcon, HouseIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  AdminTable,
  AdminTableHead,
  FilterTabs,
  readPage,
  readParam,
  SimplePagination,
  Td,
  Th,
} from "@/components/admin/admin-table";
import { RejectDialog } from "@/components/admin/property-moderation";
import { ResolveReportsButton } from "@/components/admin/report-actions";
import { StatusBadge } from "@/components/property/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requirePageRole } from "@/lib/auth-guard";
import { REPORT_REASON_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { cn, formatPKR } from "@/lib/utils";

export const metadata = { title: "Reports" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 15;

const REPORT_STATUS_STYLES: Record<ReportStatus, string> = {
  OPEN: "border-red-300 bg-red-50 text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300",
  RESOLVED: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300",
  DISMISSED: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-500/40 dark:bg-slate-500/10 dark:text-slate-300",
};

const dateFormat = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

function href(params: { view: "open" | "all"; page?: number }): string {
  const search = new URLSearchParams();
  if (params.view === "all") search.set("view", "all");
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/admin/reports?${query}` : "/admin/reports";
}

export default async function AdminReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePageRole(["ADMIN"], "/admin/reports");

  const params = await searchParams;
  const view = readParam(params.view) === "all" ? "all" : "open";
  const page = readPage(params.page);

  // Grouped by listing: each listing appears once with its reports underneath.
  const reportWhere: Prisma.PropertyReportWhereInput = view === "open" ? { status: "OPEN" } : {};
  const where: Prisma.PropertyWhereInput = { reports: { some: reportWhere } };

  const [total, openListings, allListings, properties] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.count({ where: { reports: { some: { status: "OPEN" } } } }),
    prisma.property.count({ where: { reports: { some: {} } } }),
    prisma.property.findMany({
      where,
      // Most-reported listings first.
      orderBy: [{ reports: { _count: "desc" } }, { updatedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        status: true,
        price: true,
        purpose: true,
        city: true,
        locality: true,
        images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
        owner: { select: { name: true, email: true } },
        reports: {
          where: reportWhere,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            reason: true,
            details: true,
            status: true,
            createdAt: true,
            reporter: { select: { name: true, email: true } },
          },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <FilterTabs
        options={[
          { href: href({ view: "open" }), label: "Open", active: view === "open", count: openListings },
          { href: href({ view: "all" }), label: "All reported listings", active: view === "all", count: allListings },
        ]}
      />

      {properties.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-16 text-center">
          <FlagIcon className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">
            {view === "open" ? "No open reports. Nothing to review right now." : "No listing has been reported yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {properties.map((p) => {
            const cover = p.images[0]?.url;
            const openCount = p.reports.filter((r) => r.status === "OPEN").length;
            return (
              <section
                key={p.id}
                aria-label={`Reports for ${p.title}`}
                className={cn("space-y-3 rounded-xl border bg-card p-4", openCount > 0 && "border-red-200 dark:border-red-500/30")}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                      {cover ? (
                        <Image src={cover} alt="" fill sizes="96px" className="object-cover" />
                      ) : (
                        <HouseIcon className="m-auto mt-5 size-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="max-w-md truncate font-medium">{p.title}</p>
                        <StatusBadge status={p.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatPKR(Number(p.price))}
                        {p.purpose === "RENT" && " /month"} · {p.locality}, {p.city}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Owner: {p.owner.name} ({p.owner.email})
                      </p>
                      <p className="text-xs font-medium">
                        {openCount > 0 ? (
                          <span className="text-destructive">
                            {openCount} open {openCount === 1 ? "report" : "reports"}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">No open reports</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {openCount > 0 && <ResolveReportsButton propertyId={p.id} />}
                    {(p.status === "APPROVED" || p.status === "PENDING") && (
                      <RejectDialog propertyId={p.id} title={p.title} triggerLabel="Reject listing" />
                    )}
                    <Button asChild variant="ghost" size="icon-sm" aria-label={`Open ${p.title}`}>
                      <Link href={`/properties/${p.id}`} target="_blank">
                        <ExternalLinkIcon />
                      </Link>
                    </Button>
                  </div>
                </div>

                <AdminTable minWidth={640}>
                  <AdminTableHead>
                    <Th>Reason</Th>
                    <Th>Details</Th>
                    <Th>Reported by</Th>
                    <Th>Date</Th>
                    <Th>Status</Th>
                  </AdminTableHead>
                  <tbody className="divide-y">
                    {p.reports.map((report) => (
                      <tr key={report.id}>
                        <Td className="font-medium whitespace-nowrap">{REPORT_REASON_LABELS[report.reason]}</Td>
                        <Td className="max-w-sm text-muted-foreground">
                          <p className="line-clamp-3 whitespace-pre-line">{report.details || "—"}</p>
                        </Td>
                        <Td>
                          <p>{report.reporter.name}</p>
                          <p className="text-xs text-muted-foreground">{report.reporter.email}</p>
                        </Td>
                        <Td className="whitespace-nowrap text-muted-foreground">{dateFormat.format(report.createdAt)}</Td>
                        <Td>
                          <Badge variant="outline" className={REPORT_STATUS_STYLES[report.status]}>
                            {report.status.charAt(0) + report.status.slice(1).toLowerCase()}
                          </Badge>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </AdminTable>
              </section>
            );
          })}
        </div>
      )}

      <SimplePagination page={page} totalPages={totalPages} hrefFor={(n) => href({ view, page: n })} />
    </div>
  );
}
