"use client";

import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { NumberInput } from "@/components/property-form/number-input";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AREA_UNIT_OPTIONS, FEATURE_OPTIONS, RESIDENTIAL_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { PropertyInput } from "@/lib/validations/property";

export function DetailsStep() {
  const form = useFormContext<PropertyInput>();
  const type = useWatch({ control: form.control, name: "type" });
  const [customFeature, setCustomFeature] = useState("");

  const showRooms = type !== "PLOT";
  const roomsRequired = RESIDENTIAL_TYPES.includes(type);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[1fr_auto] gap-3 sm:max-w-md">
        <FormField
          control={form.control}
          name="area"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Area</FormLabel>
              <FormControl>
                <NumberInput
                  allowDecimal
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onValueChange={(v) => field.onChange(v)}
                  placeholder="e.g. 10"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="areaUnit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Unit</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {AREA_UNIT_OPTIONS.map((unit) => (
                    <SelectItem key={unit.value} value={unit.value}>
                      {unit.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {showRooms && (
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          {(["bedrooms", "bathrooms"] as const).map((name) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {name === "bedrooms" ? "Bedrooms" : "Bathrooms"}
                    {!roomsRequired && (
                      <span className="font-normal text-muted-foreground"> (optional)</span>
                    )}
                  </FormLabel>
                  <FormControl>
                    <NumberInput
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value}
                      emptyValue={null}
                      onValueChange={(v) => field.onChange(v)}
                      placeholder="e.g. 3"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
        </div>
      )}

      <FormField
        control={form.control}
        name="features"
        render={({ field }) => {
          const selected = field.value ?? [];
          // Show standard options plus any custom features already on the listing.
          const options = [
            ...FEATURE_OPTIONS,
            ...selected.filter((f) => !(FEATURE_OPTIONS as readonly string[]).includes(f)),
          ];
          const toggle = (feature: string) =>
            field.onChange(
              selected.includes(feature)
                ? selected.filter((f) => f !== feature)
                : [...selected, feature],
            );
          const addCustom = () => {
            const value = customFeature.trim().slice(0, 40);
            if (value && !selected.includes(value)) field.onChange([...selected, value]);
            setCustomFeature("");
          };

          return (
            <FormItem>
              <FormLabel>
                Features <span className="font-normal text-muted-foreground">(optional)</span>
              </FormLabel>
              <div className="flex flex-wrap gap-2">
                {options.map((feature) => {
                  const active = selected.includes(feature);
                  return (
                    <button
                      key={feature}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggle(feature)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-colors",
                        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        active
                          ? "border-primary bg-accent text-accent-foreground"
                          : "hover:bg-muted",
                      )}
                    >
                      {active && <CheckIcon className="size-3.5" />}
                      {feature}
                    </button>
                  );
                })}
              </div>
              <div className="flex max-w-sm gap-2">
                <Input
                  value={customFeature}
                  maxLength={40}
                  placeholder="Add another feature"
                  onChange={(e) => setCustomFeature(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustom();
                    }
                  }}
                  aria-label="Custom feature"
                />
                <Button type="button" variant="outline" onClick={addCustom} disabled={!customFeature.trim()}>
                  <PlusIcon />
                  Add
                </Button>
              </div>
              <FormDescription>{selected.length} selected</FormDescription>
              <FormMessage />
            </FormItem>
          );
        }}
      />
    </div>
  );
}
