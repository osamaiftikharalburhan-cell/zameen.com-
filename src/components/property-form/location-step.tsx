"use client";

import { LocateFixedIcon, MapPinIcon, XIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import type { LatLng } from "@/components/property-form/location-map";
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
import { Skeleton } from "@/components/ui/skeleton";
import { CITIES, CITY_COORDINATES, LOCALITIES, type City } from "@/lib/constants";
import type { PropertyInput } from "@/lib/validations/property";

// Leaflet touches `window`, so the map is only rendered in the browser.
const LocationMap = dynamic(() => import("@/components/property-form/location-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

const OTHER = "__other__";
const PAKISTAN_CENTER: LatLng = [30.3753, 69.3451];

function isCity(value: string | undefined): value is City {
  return CITIES.includes(value as City);
}

export function LocationStep() {
  const form = useFormContext<PropertyInput>();
  const city = useWatch({ control: form.control, name: "city" });
  const locality = useWatch({ control: form.control, name: "locality" }) ?? "";
  const latitude = useWatch({ control: form.control, name: "latitude" });
  const longitude = useWatch({ control: form.control, name: "longitude" });
  const { errors } = useFormState({ control: form.control, name: ["latitude", "longitude"] });

  const localities = isCity(city) ? LOCALITIES[city] : [];
  const position: LatLng | null =
    latitude !== null && latitude !== undefined && longitude !== null && longitude !== undefined
      ? [latitude, longitude]
      : null;

  // Free-text locality when it isn't one of the suggestions (or "Other" was chosen).
  const [customLocality, setCustomLocality] = useState(
    () => locality !== "" && !localities.includes(locality),
  );

  // Where the map is looking: the saved pin first, otherwise the city.
  const [focus, setFocus] = useState<{ center: LatLng; zoom: number }>(() =>
    position
      ? { center: position, zoom: 15 }
      : isCity(city)
        ? { center: CITY_COORDINATES[city], zoom: 12 }
        : { center: PAKISTAN_CENTER, zoom: 5 },
  );

  function setPin(lat: number | null, lng: number | null) {
    form.setValue("latitude", lat, { shouldDirty: true, shouldValidate: true });
    form.setValue("longitude", lng, { shouldDirty: true, shouldValidate: true });
  }

  function handleCityChange(next: string) {
    if (!isCity(next)) return;
    form.setValue("city", next, { shouldDirty: true, shouldValidate: true });
    form.setValue("locality", "", { shouldDirty: true });
    setCustomLocality(false);
    setPin(null, null);
    setFocus({ center: CITY_COORDINATES[next], zoom: 12 });
  }

  const pinError = errors.latitude?.message ?? errors.longitude?.message;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="city"
          render={({ field }) => (
            <FormItem>
              <FormLabel>City</FormLabel>
              <Select value={field.value ?? ""} onValueChange={handleCityChange}>
                <FormControl>
                  <SelectTrigger className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Select a city" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CITIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="locality"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Locality / area</FormLabel>
              <Select
                disabled={!isCity(city)}
                value={customLocality ? OTHER : field.value}
                onValueChange={(value) => {
                  if (value === OTHER) {
                    setCustomLocality(true);
                    field.onChange("");
                  } else {
                    setCustomLocality(false);
                    field.onChange(value);
                  }
                }}
              >
                <FormControl>
                  <SelectTrigger className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder={isCity(city) ? "Select a locality" : "Choose a city first"} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {localities.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                  <SelectItem value={OTHER}>Other (type it)</SelectItem>
                </SelectContent>
              </Select>
              {customLocality && (
                <Input
                  autoFocus
                  className="mt-2"
                  placeholder="e.g. Askari 11"
                  maxLength={100}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  aria-label="Locality name"
                />
              )}
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="address"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Address <span className="font-normal text-muted-foreground">(optional)</span>
            </FormLabel>
            <FormControl>
              <Input
                placeholder="e.g. House 12, Street 4, Block C"
                maxLength={200}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value === "" ? null : e.target.value)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-medium">
              Map location <span className="font-normal text-muted-foreground">(optional)</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Click on the map to drop a pin, then drag it to the exact spot.
            </p>
          </div>
          {position && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFocus({ center: position, zoom: 16 })}
              >
                <LocateFixedIcon />
                Go to pin
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setPin(null, null)}>
                <XIcon />
                Remove pin
              </Button>
            </div>
          )}
        </div>

        {/* `isolate` keeps Leaflet's high z-indexes below the navbar and dropdowns. */}
        <div className="relative isolate h-72 overflow-hidden rounded-lg border sm:h-96">
          <LocationMap
            focus={focus.center}
            focusZoom={focus.zoom}
            position={position}
            onPick={(lat, lng) => setPin(lat, lng)}
          />
        </div>

        <FormDescription className="flex items-center gap-1.5">
          <MapPinIcon className="size-4" />
          {position
            ? `Pinned at ${position[0].toFixed(5)}, ${position[1].toFixed(5)}`
            : "No pin yet — buyers will only see the locality."}
        </FormDescription>
        {pinError && <p className="text-sm text-destructive">{pinError}</p>}
      </div>
    </div>
  );
}
