"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch, type DefaultValues } from "react-hook-form";

import { ProjectPhotosField } from "@/components/admin/project-photos-field";
import { useAdminAction } from "@/components/admin/use-admin-action";
import type { LatLng } from "@/components/property-form/location-map";
import { NumberInput } from "@/components/property-form/number-input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { createProject, updateProject } from "@/lib/admin-actions";
import {
  CITIES,
  CITY_COORDINATES,
  MAX_PROJECT_IMAGES,
  PAKISTAN_CENTER,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUSES,
} from "@/lib/constants";
import { formatPKR } from "@/lib/utils";
import { projectSchema, slugify, type ProjectInput } from "@/lib/validations/project";

// Leaflet touches `window`, so the map only renders in the browser.
const LocationMap = dynamic(() => import("@/components/property-form/location-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

const EMPTY: DefaultValues<ProjectInput> = {
  name: "",
  slug: "",
  developerName: "",
  description: "",
  coverImage: "",
  images: [],
  status: "UPCOMING",
  paymentPlan: "",
  amenities: [],
  isFeatured: false,
};

/** One amenity per line; blank lines and repeats are dropped. */
function parseAmenities(text: string): string[] {
  return [...new Set(text.split("\n").map((line) => line.trim()).filter(Boolean))];
}

type ProjectFormProps =
  | { projectId?: undefined; initial?: undefined }
  | { projectId: string; initial: DefaultValues<ProjectInput> };

export function ProjectForm({ projectId, initial = EMPTY }: ProjectFormProps) {
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const [coverUploading, setCoverUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  // Kept as text so blank lines don't disappear while typing.
  const [amenitiesText, setAmenitiesText] = useState(() => (initial.amenities ?? []).join("\n"));

  const form = useForm<ProjectInput>({ resolver: zodResolver(projectSchema), defaultValues: initial });
  const [name, slug, city, price, latitude, longitude] = useWatch({
    control: form.control,
    name: ["name", "slug", "city", "startingPrice", "latitude", "longitude"],
  });

  const position: LatLng | null =
    typeof latitude === "number" && typeof longitude === "number" ? [latitude, longitude] : null;
  // The saved pin first, then the chosen city. Doesn't follow later pin moves.
  const [savedPin] = useState(position);
  const focus: LatLng =
    savedPin && city === initial.city ? savedPin : city ? CITY_COORDINATES[city] : PAKISTAN_CENTER;

  function onSubmit(values: ProjectInput) {
    run(() => (projectId ? updateProject(projectId, values) : createProject(values)), {
      onSuccess: () => router.push("/admin/projects"),
      onError: (result) => {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof ProjectInput, { message }, { shouldFocus: true });
        }
      },
    });
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="max-w-3xl space-y-6 rounded-xl border bg-card p-5 sm:p-6"
        noValidate
      >
        <h2 className="text-lg font-semibold">{projectId ? "Edit project" : "New project"}</h2>

        <div className="grid items-start gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Ravi Greens" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Page link (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="Created from the name" {...field} />
                </FormControl>
                <FormDescription className="break-all">
                  /projects/{slug || slugify(name ?? "") || "…"}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="developerName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Developer name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="startingPrice"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Starting price (PKR)</FormLabel>
                <FormControl>
                  <NumberInput
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value)}
                  />
                </FormControl>
                {typeof price === "number" && <FormDescription>{formatPKR(price)}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full" ref={field.ref} onBlur={field.onBlur}>
                      <SelectValue placeholder="Choose a city" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CITIES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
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
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full" ref={field.ref} onBlur={field.onBlur}>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PROJECT_STATUSES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {PROJECT_STATUS_LABELS[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={6} maxLength={5000} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="coverImage"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cover photo</FormLabel>
              <ProjectPhotosField
                label="Cover photo"
                max={1}
                value={field.value ? [field.value] : []}
                onChange={(urls) =>
                  form.setValue("coverImage", urls[0] ?? "", { shouldDirty: true, shouldValidate: true })
                }
                disabled={pending}
                onUploadingChange={setCoverUploading}
              />
              <FormDescription>JPG, PNG or WebP, up to 10 MB.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="images"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Gallery photos (optional)</FormLabel>
              <ProjectPhotosField
                label="Gallery photo"
                max={MAX_PROJECT_IMAGES}
                value={field.value}
                onChange={(urls) => form.setValue("images", urls, { shouldDirty: true, shouldValidate: true })}
                disabled={pending}
                onUploadingChange={setGalleryUploading}
              />
              <FormDescription>Up to {MAX_PROJECT_IMAGES}, shown after the cover photo.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amenities"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amenities (optional)</FormLabel>
              <FormControl>
                <Textarea
                  rows={5}
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={amenitiesText}
                  onChange={(event) => {
                    setAmenitiesText(event.target.value);
                    field.onChange(parseAmenities(event.target.value));
                  }}
                />
              </FormControl>
              <FormDescription>One per line, for example &quot;Underground electricity&quot;.</FormDescription>
              <FormMessage />
              {Array.isArray(form.formState.errors.amenities) && (
                <p className="text-sm text-destructive">Each amenity must be at most 60 characters.</p>
              )}
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="paymentPlan"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment plan (optional)</FormLabel>
              <FormControl>
                <Textarea rows={5} maxLength={2000} {...field} />
              </FormControl>
              <FormDescription>Line breaks are kept on the project page.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-2">
          <p className="text-sm font-medium">Location</p>
          <p className="text-sm text-muted-foreground">
            Click the map to place the pin, or drag the pin to adjust it.
          </p>
          <div className="relative isolate h-72 overflow-hidden rounded-xl border bg-muted">
            <LocationMap
              focus={focus}
              focusZoom={focus === savedPin ? 14 : city ? 11 : 5}
              position={position}
              onPick={(lat, lng) => {
                form.setValue("latitude", lat, { shouldDirty: true, shouldValidate: true });
                form.setValue("longitude", lng, { shouldDirty: true, shouldValidate: true });
              }}
            />
          </div>
          {(form.formState.errors.latitude ?? form.formState.errors.longitude) && (
            <p role="alert" className="text-sm text-destructive">
              {(form.formState.errors.latitude ?? form.formState.errors.longitude)?.message}
            </p>
          )}
        </div>

        <FormField
          control={form.control}
          name="isFeatured"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center gap-2">
              <FormControl>
                <input
                  type="checkbox"
                  checked={field.value}
                  onChange={(event) => field.onChange(event.target.checked)}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  name={field.name}
                  className="size-4 accent-primary"
                />
              </FormControl>
              <FormLabel className="font-normal">Featured (shown first on the projects page)</FormLabel>
            </FormItem>
          )}
        />

        <div className="flex flex-wrap gap-3 border-t pt-5">
          <Button type="submit" disabled={pending || coverUploading || galleryUploading}>
            {pending && <Loader2Icon className="animate-spin" />}
            {projectId ? "Save changes" : "Create project"}
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/projects">Cancel</Link>
          </Button>
        </div>
      </form>
    </Form>
  );
}
