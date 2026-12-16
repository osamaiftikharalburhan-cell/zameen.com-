"use client";

import type { AreaUnit, PropertyType, Purpose } from "@prisma/client";
import { BadgeCheckIcon, RotateCcwIcon, SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AREA_UNIT_OPTIONS,
  CITIES,
  LOCALITIES,
  PROPERTY_TYPE_LABELS,
  PROPERTY_TYPES,
  type City,
} from "@/lib/constants";
import {
  BEDROOM_OPTIONS,
  DEFAULT_FILTERS,
  propertiesHref,
  type PropertyFilters as Filters,
} from "@/lib/property-filters";
import { cn, formatPrice } from "@/lib/utils";

// Radix Select can't use "" as an item value, so "any" means "no filter".
const ANY = "any";

type Draft = {
  purpose: Purpose | typeof ANY;
  city: City | typeof ANY;
  locality: string;
  type: PropertyType | typeof ANY;
  minPrice: string;
  maxPrice: string;
  beds: number | null;
  minArea: string;
  maxArea: string;
  areaUnit: AreaUnit;
  verified: boolean;
};

function toDraft(filters: Filters): Draft {
  return {
    purpose: filters.purpose ?? ANY,
    city: filters.city ?? ANY,
    locality: filters.locality ?? "",
    type: filters.type ?? ANY,
    minPrice: filters.minPrice?.toString() ?? "",
    maxPrice: filters.maxPrice?.toString() ?? "",
    beds: filters.beds ?? null,
    minArea: filters.minArea?.toString() ?? "",
    maxArea: filters.maxArea?.toString() ?? "",
    areaUnit: filters.areaUnit,
    verified: filters.verified,
  };
}

function toNumber(value: string): number | undefined {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n > 0 ? n : undefined;
}

const PURPOSE_CHOICES: { value: Draft["purpose"]; label: string }[] = [
  { value: ANY, label: "All" },
  { value: "SALE", label: "Buy" },
  { value: "RENT", label: "Rent" },
];

function ChoiceButton({
  active,
  children,
  onClick,
  className,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 rounded-md border text-sm font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background hover:bg-accent hover:text-accent-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

function PriceHint({ value }: { value: string }) {
  const n = toNumber(value);
  return (
    <p className="h-4 text-xs text-muted-foreground" aria-live="polite">
      {n !== undefined ? `PKR ${formatPrice(n)}` : ""}
    </p>
  );
}

type PropertyFiltersProps = {
  filters: Filters;
  /** Called after the URL is updated (e.g. to close the mobile sheet). */
  onApplied?: () => void;
};

/**
 * Filter form. Changes are kept as a local draft and written to the URL on "Apply"
 * (the page re-renders on the server with the new search params).
 * Remount it with a `key` when the URL filters change so the draft resets.
 */
export function PropertyFilters({ filters, onApplied }: PropertyFiltersProps) {
  const router = useRouter();
  const id = useId();
  const [draft, setDraft] = useState<Draft>(() => toDraft(filters));

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  const localities = draft.city === ANY ? [] : LOCALITIES[draft.city];

  function apply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Filters = {
      purpose: draft.purpose === ANY ? undefined : draft.purpose,
      city: draft.city === ANY ? undefined : draft.city,
      locality: draft.locality.trim() || undefined,
      type: draft.type === ANY ? undefined : draft.type,
      minPrice: toNumber(draft.minPrice),
      maxPrice: toNumber(draft.maxPrice),
      beds: draft.beds ?? undefined,
      minArea: toNumber(draft.minArea),
      maxArea: toNumber(draft.maxArea),
      areaUnit: draft.areaUnit,
      verified: draft.verified,
      sort: filters.sort,
      page: 1,
      // Applying filters in map view stays in map view.
      view: filters.view,
    };
    // Integers only for price, like the stored value.
    if (next.minPrice !== undefined) next.minPrice = Math.round(next.minPrice);
    if (next.maxPrice !== undefined) next.maxPrice = Math.round(next.maxPrice);
    router.push(propertiesHref(next), { scroll: false });
    onApplied?.();
  }

  function reset() {
    setDraft(toDraft(DEFAULT_FILTERS));
    router.push(propertiesHref({ ...DEFAULT_FILTERS, sort: filters.sort, view: filters.view }), { scroll: false });
    onApplied?.();
  }

  return (
    <form onSubmit={apply} className="space-y-6" noValidate>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Purpose</legend>
        <div className="grid grid-cols-3 gap-2">
          {PURPOSE_CHOICES.map((choice) => (
            <ChoiceButton
              key={choice.value}
              active={draft.purpose === choice.value}
              onClick={() => update("purpose", choice.value)}
            >
              {choice.label}
            </ChoiceButton>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor={`${id}-city`}>City</Label>
        <Select
          value={draft.city}
          onValueChange={(value) => {
            setDraft((d) => ({ ...d, city: value as Draft["city"], locality: "" }));
          }}
        >
          <SelectTrigger id={`${id}-city`} className="w-full">
            <SelectValue placeholder="All cities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All cities</SelectItem>
            {CITIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-locality`}>Locality</Label>
        <Input
          id={`${id}-locality`}
          list={`${id}-localities`}
          placeholder={draft.city === ANY ? "e.g. DHA Phase 6" : `Search in ${draft.city}`}
          maxLength={100}
          value={draft.locality}
          onChange={(e) => update("locality", e.target.value)}
        />
        <datalist id={`${id}-localities`}>
          {localities.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-type`}>Property type</Label>
        <Select value={draft.type} onValueChange={(value) => update("type", value as Draft["type"])}>
          <SelectTrigger id={`${id}-type`} className="w-full">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All types</SelectItem>
            {PROPERTY_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {PROPERTY_TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Price (PKR)</legend>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor={`${id}-min-price`} className="sr-only">
              Minimum price
            </Label>
            <Input
              id={`${id}-min-price`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              placeholder="Min"
              value={draft.minPrice}
              onChange={(e) => update("minPrice", e.target.value)}
            />
            <PriceHint value={draft.minPrice} />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-max-price`} className="sr-only">
              Maximum price
            </Label>
            <Input
              id={`${id}-max-price`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              placeholder="Max"
              value={draft.maxPrice}
              onChange={(e) => update("maxPrice", e.target.value)}
            />
            <PriceHint value={draft.maxPrice} />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Bedrooms</legend>
        <div className="grid grid-cols-6 gap-1.5">
          <ChoiceButton active={draft.beds === null} onClick={() => update("beds", null)}>
            Any
          </ChoiceButton>
          {BEDROOM_OPTIONS.map((n) => (
            <ChoiceButton key={n} active={draft.beds === n} onClick={() => update("beds", n)}>
              {n}+
            </ChoiceButton>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Area</legend>
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <div>
            <Label htmlFor={`${id}-min-area`} className="sr-only">
              Minimum area
            </Label>
            <Input
              id={`${id}-min-area`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder="Min"
              value={draft.minArea}
              onChange={(e) => update("minArea", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor={`${id}-max-area`} className="sr-only">
              Maximum area
            </Label>
            <Input
              id={`${id}-max-area`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder="Max"
              value={draft.maxArea}
              onChange={(e) => update("maxArea", e.target.value)}
            />
          </div>
          <Select value={draft.areaUnit} onValueChange={(value) => update("areaUnit", value as AreaUnit)}>
            <SelectTrigger className="w-[104px]" aria-label="Area unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AREA_UNIT_OPTIONS.map((u) => (
                <SelectItem key={u.value} value={u.value}>
                  {u.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </fieldset>

      <label
        htmlFor={`${id}-verified`}
        className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-accent/50"
      >
        <input
          id={`${id}-verified`}
          type="checkbox"
          checked={draft.verified}
          onChange={(e) => update("verified", e.target.checked)}
          className="size-4 accent-primary"
        />
        <span className="flex flex-1 items-center gap-1.5 font-medium">
          <BadgeCheckIcon className="size-4 text-primary" />
          Verified listings only
        </span>
      </label>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={reset} className="flex-1">
          <RotateCcwIcon />
          Reset
        </Button>
        <Button type="submit" className="flex-1">
          <SearchIcon />
          Apply
        </Button>
      </div>
    </form>
  );
}
