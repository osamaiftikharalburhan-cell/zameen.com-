"use client";

import type { PropertyType, Purpose } from "@prisma/client";
import {
  BuildingIcon,
  HouseIcon,
  LandPlotIcon,
  StoreIcon,
  TreesIcon,
  type LucideIcon,
} from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";

import { NumberInput } from "@/components/property-form/number-input";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PROPERTY_TYPE_LABELS } from "@/lib/constants";
import { cn, formatPKR } from "@/lib/utils";
import type { PropertyInput } from "@/lib/validations/property";

const PURPOSE_OPTIONS: { value: Purpose; label: string; hint: string }[] = [
  { value: "SALE", label: "Sell", hint: "List for sale" },
  { value: "RENT", label: "Rent out", hint: "Monthly rent" },
];

const TYPE_ICONS: Record<PropertyType, LucideIcon> = {
  HOUSE: HouseIcon,
  FLAT: BuildingIcon,
  PLOT: LandPlotIcon,
  COMMERCIAL: StoreIcon,
  FARMHOUSE: TreesIcon,
};

const TYPES = Object.keys(TYPE_ICONS) as PropertyType[];

function choiceClass(selected: boolean): string {
  return cn(
    "flex rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
    selected ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted",
  );
}

export function BasicInfoStep() {
  const form = useFormContext<PropertyInput>();
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const description = useWatch({ control: form.control, name: "description" }) ?? "";

  return (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="purpose"
        render={({ field }) => (
          <FormItem>
            <FormLabel>I want to</FormLabel>
            <div role="radiogroup" className="grid grid-cols-2 gap-3">
              {PURPOSE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={field.value === option.value}
                  onClick={() => field.onChange(option.value)}
                  className={cn(choiceClass(field.value === option.value), "flex-col")}
                >
                  <span className="font-medium">{option.label}</span>
                  <span className="text-xs text-muted-foreground">{option.hint}</span>
                </button>
              ))}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Property type</FormLabel>
            <div role="radiogroup" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {TYPES.map((type) => {
                const Icon = TYPE_ICONS[type];
                const selected = field.value === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      field.onChange(type);
                      // Plots don't have rooms.
                      if (type === "PLOT") {
                        form.setValue("bedrooms", null);
                        form.setValue("bathrooms", null);
                      }
                    }}
                    className={cn(choiceClass(selected), "flex-col items-center gap-1.5 text-center")}
                  >
                    <Icon className="size-5" />
                    <span className="text-sm font-medium">{PROPERTY_TYPE_LABELS[type]}</span>
                  </button>
                );
              })}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Title</FormLabel>
            <FormControl>
              <Input placeholder="e.g. 10 Marla Modern House in DHA Phase 6" maxLength={120} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                rows={6}
                maxLength={5000}
                placeholder="Describe the property: condition, nearby landmarks, special features…"
                {...field}
              />
            </FormControl>
            <FormDescription className="flex justify-between">
              <span>At least 30 characters.</span>
              <span>{description.length}/5000</span>
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="price"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{purpose === "RENT" ? "Monthly rent (PKR)" : "Price (PKR)"}</FormLabel>
            <FormControl>
              <NumberInput
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onValueChange={(v) => field.onChange(v)}
                placeholder={purpose === "RENT" ? "e.g. 85000" : "e.g. 15000000"}
              />
            </FormControl>
            <FormDescription>
              {typeof field.value === "number" && field.value > 0
                ? `${formatPKR(field.value)}${purpose === "RENT" ? " per month" : ""}`
                : "Enter the full amount in rupees."}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
