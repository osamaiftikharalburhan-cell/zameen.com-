"use client";

import { ArrowUpDownIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  propertiesHref,
  SORT_OPTIONS,
  type PropertyFilters,
  type SortValue,
} from "@/lib/property-filters";

export function SortSelect({ filters }: { filters: PropertyFilters }) {
  const router = useRouter();

  return (
    <Select
      value={filters.sort}
      onValueChange={(value) => {
        router.push(propertiesHref(filters, { sort: value as SortValue, page: 1 }), { scroll: false });
      }}
    >
      <SelectTrigger className="w-[190px]" aria-label="Sort properties">
        <ArrowUpDownIcon className="text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
