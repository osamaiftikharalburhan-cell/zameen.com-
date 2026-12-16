import { BadgeCheckIcon, CheckIcon, HouseIcon, MinusIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  CompareEmptyState,
  CompareSync,
  RemoveFromCompareButton,
} from "@/components/compare/compare-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MAX_COMPARE, PROPERTY_TYPE_LABELS, PURPOSE_LABELS } from "@/lib/constants";
import { getCompareProperties, type CompareProperty } from "@/lib/queries/properties";
import { cn, formatArea, formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Compare properties",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-z0-9]{1,40}$/i;
const dateFormat = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

function parseIds(raw: string | string[] | undefined): string[] {
  const value = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const ids = value
    .split(",")
    .map((id) => id.trim())
    .filter((id) => ID_PATTERN.test(id));
  return [...new Set(ids)].slice(0, MAX_COMPARE);
}

type Row = {
  label: string;
  render: (p: CompareProperty) => React.ReactNode;
  /** Ids of the "best" values in this row, highlighted. */
  best?: Set<string>;
};

/** Ids with the minimum (or maximum) value — only when there's a real difference. */
function extremes(
  items: CompareProperty[],
  value: (p: CompareProperty) => number | null,
  mode: "min" | "max",
): Set<string> {
  const values = items
    .map((p) => ({ id: p.id, v: value(p) }))
    .filter((x): x is { id: string; v: number } => x.v !== null);
  if (values.length < 2) return new Set();
  const target = mode === "min" ? Math.min(...values.map((x) => x.v)) : Math.max(...values.map((x) => x.v));
  const winners = values.filter((x) => x.v === target);
  return winners.length === values.length ? new Set() : new Set(winners.map((x) => x.id));
}

const Dash = () => <MinusIcon className="size-4 text-muted-foreground" aria-label="Not available" />;

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string | string[] }>;
}) {
  const { ids: rawIds } = await searchParams;
  const ids = parseIds(rawIds);
  const properties = await getCompareProperties(ids);
  const missing = ids.length - properties.length;

  // Price comparisons only make sense when all listings are sale (or all rent).
  const samePurpose = new Set(properties.map((p) => p.purpose)).size === 1;
  const allFeatures = [...new Set(properties.flatMap((p) => p.features))].sort((a, b) =>
    a.localeCompare(b),
  );

  const rows: Row[] = [
    {
      label: "Price",
      best: samePurpose ? extremes(properties, (p) => p.price, "min") : new Set(),
      render: (p) => (
        <span className="font-semibold text-primary">
          {formatPKR(p.price)}
          {p.purpose === "RENT" && <span className="font-normal text-muted-foreground"> /month</span>}
        </span>
      ),
    },
    {
      label: "Area",
      best: extremes(properties, (p) => p.areaSqft, "max"),
      render: (p) => (
        <div>
          <p className="font-medium">{formatArea(p.area, p.areaUnit)}</p>
          {p.areaUnit !== "SQFT" && (
            <p className="text-xs text-muted-foreground">
              ≈ {Math.round(p.areaSqft).toLocaleString("en-PK")} Sq. Ft.
            </p>
          )}
        </div>
      ),
    },
    {
      label: "Price per Sq. Ft.",
      best: samePurpose ? extremes(properties, (p) => p.price / p.areaSqft, "min") : new Set(),
      render: (p) => `PKR ${Math.round(p.price / p.areaSqft).toLocaleString("en-PK")}`,
    },
    {
      label: "Bedrooms",
      best: extremes(properties, (p) => p.bedrooms, "max"),
      render: (p) => (p.bedrooms !== null ? p.bedrooms : <Dash />),
    },
    {
      label: "Bathrooms",
      best: extremes(properties, (p) => p.bathrooms, "max"),
      render: (p) => (p.bathrooms !== null ? p.bathrooms : <Dash />),
    },
    { label: "Type", render: (p) => PROPERTY_TYPE_LABELS[p.type] },
    { label: "Purpose", render: (p) => PURPOSE_LABELS[p.purpose] },
    {
      label: "Location",
      render: (p) => (
        <span>
          {p.locality}, <span className="text-muted-foreground">{p.city}</span>
        </span>
      ),
    },
    {
      label: "Verified",
      render: (p) =>
        p.isVerified ? (
          <span className="flex items-center gap-1 text-primary">
            <BadgeCheckIcon className="size-4" /> Yes
          </span>
        ) : (
          <span className="text-muted-foreground">No</span>
        ),
    },
    { label: "Listed on", render: (p) => dateFormat.format(p.createdAt) },
  ];

  const labelCell =
    "sticky left-0 z-10 w-36 min-w-36 bg-background px-4 py-3 text-left align-top text-sm font-medium text-muted-foreground sm:w-48";
  const valueCell = "min-w-56 px-4 py-3 align-top text-sm";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
      <CompareSync
        hasIds={ids.length > 0}
        items={properties.map((p) => ({ id: p.id, title: p.title, imageUrl: p.imageUrl }))}
      />

      <div className="mb-8 flex flex-col items-center gap-4 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Compare properties</h1>
          <p className="text-muted-foreground">
            Side-by-side view of up to {MAX_COMPARE} listings. Best values are highlighted.
          </p>
        </div>
        {properties.length > 0 && properties.length < MAX_COMPARE && (
          <Button asChild variant="outline">
            <Link href="/properties">
              <PlusIcon />
              Add another property
            </Link>
          </Button>
        )}
      </div>

      {missing > 0 && (
        <p className="mb-6 rounded-lg border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          {missing} {missing === 1 ? "listing is" : "listings are"} no longer available and{" "}
          {missing === 1 ? "was" : "were"} removed from the comparison.
        </p>
      )}

      {properties.length === 0 ? (
        <CompareEmptyState />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b">
                <th scope="col" className={cn(labelCell, "align-bottom")}>
                  <span className="sr-only">Property</span>
                </th>
                {properties.map((p) => (
                  <th key={p.id} scope="col" className={cn(valueCell, "text-left font-normal")}>
                    <div className="space-y-2">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt={p.title}
                            fill
                            sizes="(min-width: 1024px) 320px, 224px"
                            className="object-cover"
                          />
                        ) : (
                          <HouseIcon className="m-auto mt-[30%] size-8 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/properties/${p.id}`}
                          className="line-clamp-2 font-semibold hover:text-primary hover:underline"
                        >
                          {p.title}
                        </Link>
                        <RemoveFromCompareButton
                          id={p.id}
                          title={p.title}
                          remainingIds={properties.filter((o) => o.id !== p.id).map((o) => o.id)}
                        />
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className={labelCell}>
                    {row.label}
                  </th>
                  {properties.map((p) => {
                    const isBest = row.best?.has(p.id) ?? false;
                    return (
                      <td key={p.id} className={cn(valueCell, isBest && "bg-accent/60")}>
                        <div className="flex flex-wrap items-center gap-2">
                          {row.render(p)}
                          {isBest && (
                            <Badge variant="outline" className="border-primary/30 text-primary">
                              Best
                            </Badge>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}

              <tr className="bg-muted/50">
                <th scope="rowgroup" colSpan={properties.length + 1} className="px-4 py-2 text-left text-sm font-semibold">
                  Features ({allFeatures.length})
                </th>
              </tr>
              {allFeatures.length === 0 ? (
                <tr>
                  <td colSpan={properties.length + 1} className="px-4 py-3 text-sm text-muted-foreground">
                    None of these listings mention any features.
                  </td>
                </tr>
              ) : (
                allFeatures.map((feature) => (
                  <tr key={feature}>
                    <th scope="row" className={cn(labelCell, "font-normal")}>
                      {feature}
                    </th>
                    {properties.map((p) => (
                      <td key={p.id} className={valueCell}>
                        {p.features.includes(feature) ? (
                          <CheckIcon className="size-4 text-primary" aria-label="Yes" />
                        ) : (
                          <Dash />
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}

              <tr>
                <th scope="row" className={labelCell}>
                  <span className="sr-only">Actions</span>
                </th>
                {properties.map((p) => (
                  <td key={p.id} className={valueCell}>
                    <Button asChild className="w-full">
                      <Link href={`/properties/${p.id}`}>View details</Link>
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
