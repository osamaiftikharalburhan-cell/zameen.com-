import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Same table styling as /dashboard/properties, shared by all admin pages. */
export function AdminTable({ minWidth = 760, children }: { minWidth?: number; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function AdminTableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b bg-muted/50 text-left text-xs tracking-wide text-muted-foreground uppercase">
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={cn("px-4 py-3 font-medium", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-muted-foreground">
        {children}
      </td>
    </tr>
  );
}

/** Tab-like links for a status/role filter kept in the URL. */
export function FilterTabs({
  options,
}: {
  options: { href: string; label: string; active: boolean; count?: number }[];
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((option) => (
        <Link
          key={option.href}
          href={option.href}
          aria-current={option.active ? "page" : undefined}
          className={cn(
            "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
            option.active
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-background hover:bg-accent hover:text-accent-foreground",
          )}
        >
          {option.label}
          {option.count !== undefined && <span className="ml-1.5 opacity-75">{option.count}</span>}
        </Link>
      ))}
    </div>
  );
}

/** Plain GET search form: works without JavaScript and keeps the query in the URL. */
export function SearchForm({
  placeholder,
  defaultValue,
  hidden = {},
}: {
  placeholder: string;
  defaultValue?: string;
  /** Other params to keep when searching (e.g. the active status filter). */
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form method="get" role="search" className="flex w-full gap-2 sm:w-auto">
      {Object.entries(hidden).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null,
      )}
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-72 dark:bg-input/30"
      />
      <Button type="submit" variant="outline">
        Search
      </Button>
    </form>
  );
}

/** Previous / next links for simple offset pagination. */
export function SimplePagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted-foreground">
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={hrefFor(page - 1)}>Previous</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
        )}
        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={hrefFor(page + 1)}>Next</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
          </Button>
        )}
      </div>
    </nav>
  );
}

/** Reads a single string search param. */
export function readParam(value: string | string[] | undefined): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  const trimmed = first?.trim();
  return trimmed ? trimmed.slice(0, 100) : undefined;
}

/** Page number from the URL, at least 1. */
export function readPage(value: string | string[] | undefined): number {
  const n = Number(readParam(value));
  return Number.isInteger(n) && n > 0 ? Math.min(n, 10_000) : 1;
}
