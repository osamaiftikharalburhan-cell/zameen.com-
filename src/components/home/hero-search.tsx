"use client";

import type { PropertyType, Purpose } from "@prisma/client";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CITIES, PRICE_PRESETS, PROPERTY_TYPE_LABELS, PROPERTY_TYPES } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";

// Radix Select can't use "" as an item value, so "any" means "no filter".
const ANY = "any";

export function HeroSearch() {
  const router = useRouter();
  const [purpose, setPurpose] = useState<Purpose>("SALE");
  const [city, setCity] = useState<string>(ANY);
  const [type, setType] = useState<PropertyType | typeof ANY>(ANY);
  const [minPrice, setMinPrice] = useState<string>(ANY);
  const [maxPrice, setMaxPrice] = useState<string>(ANY);

  const presets = PRICE_PRESETS[purpose];
  const maxOptions = minPrice === ANY ? presets : presets.filter((p) => p > Number(minPrice));
  const minOptions = maxPrice === ANY ? presets : presets.filter((p) => p < Number(maxPrice));

  function handlePurposeChange(value: string) {
    setPurpose(value as Purpose);
    // Sale and rent prices are on different scales — reset the range.
    setMinPrice(ANY);
    setMaxPrice(ANY);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams({ purpose });
    if (city !== ANY) params.set("city", city);
    if (type !== ANY) params.set("type", type);
    if (minPrice !== ANY) params.set("minPrice", minPrice);
    if (maxPrice !== ANY) params.set("maxPrice", maxPrice);
    router.push(`/properties?${params.toString()}`);
  }

  return (
    <div className="w-full rounded-2xl bg-background p-4 text-foreground shadow-2xl ring-1 ring-black/5 sm:p-5">
      <Tabs value={purpose} onValueChange={handlePurposeChange} className="mb-4">
        <TabsList className="h-10">
          <TabsTrigger value="SALE" className="px-6">
            Buy
          </TabsTrigger>
          <TabsTrigger value="RENT" className="px-6">
            Rent
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto] lg:items-end"
      >
        <div className="space-y-1.5">
          <Label htmlFor="search-city" className="text-xs text-muted-foreground">
            City
          </Label>
          <Select value={city} onValueChange={setCity}>
            <SelectTrigger id="search-city" className="h-11 w-full">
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

        <div className="space-y-1.5">
          <Label htmlFor="search-type" className="text-xs text-muted-foreground">
            Property type
          </Label>
          <Select value={type} onValueChange={(v) => setType(v as PropertyType | typeof ANY)}>
            <SelectTrigger id="search-type" className="h-11 w-full">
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

        <div className="space-y-1.5">
          <Label htmlFor="search-min" className="text-xs text-muted-foreground">
            Min price (PKR)
          </Label>
          <Select value={minPrice} onValueChange={setMinPrice}>
            <SelectTrigger id="search-min" className="h-11 w-full">
              <SelectValue placeholder="No min" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>No min</SelectItem>
              {minOptions.map((p) => (
                <SelectItem key={p} value={String(p)}>
                  {formatPrice(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="search-max" className="text-xs text-muted-foreground">
            Max price (PKR)
          </Label>
          <Select value={maxPrice} onValueChange={setMaxPrice}>
            <SelectTrigger id="search-max" className="h-11 w-full">
              <SelectValue placeholder="No max" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>No max</SelectItem>
              {maxOptions.map((p) => (
                <SelectItem key={p} value={String(p)}>
                  {formatPrice(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" size="lg" className="h-11 sm:col-span-2 lg:col-span-1 lg:px-8">
          <SearchIcon />
          Search
        </Button>
      </form>
    </div>
  );
}
