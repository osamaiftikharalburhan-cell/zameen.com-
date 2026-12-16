"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2Icon, ExternalLinkIcon, ImagePlusIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { Textarea } from "@/components/ui/textarea";
import { saveAgencyProfile } from "@/lib/agency-actions";
import {
  ACCEPTED_IMAGE_TYPES,
  checkImageFile,
  getUploadSignature,
  uploadToCloudinary,
} from "@/lib/cloudinary-upload";
import { agencySchema, type AgencyInput } from "@/lib/validations/agency";

type AgencyFormProps = {
  initial: AgencyInput;
  /** Public profile link, shown once the agency exists. */
  profileHref: string | null;
};

function LogoField({
  value,
  onChange,
  disabled,
}: {
  value: AgencyInput["logo"];
  onChange: (logo: AgencyInput["logo"]) => void;
  disabled: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = await checkImageFile(file);
    if (problem) {
      toast.error(`Logo: ${problem}`);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setProgress(0);
    try {
      const signature = await getUploadSignature();
      const uploaded = await uploadToCloudinary(file, signature, setProgress);
      onChange(uploaded);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const uploading = progress !== null;

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {value ? (
          <Image src={value.url} alt="Agency logo" fill sizes="80px" className="object-contain p-1" />
        ) : (
          <Building2Icon className="size-8 text-muted-foreground" />
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 text-xs font-medium">
            {progress}%
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
        <Button type="button" variant="outline" size="sm" disabled={disabled || uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? <Loader2Icon className="animate-spin" /> : <ImagePlusIcon />}
          {value ? "Change logo" : "Upload logo"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" disabled={disabled || uploading} onClick={() => onChange(null)}>
            <Trash2Icon />
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}

export function AgencyForm({ initial, profileHref }: AgencyFormProps) {
  const [pending, startTransition] = useTransition();
  const form = useForm<AgencyInput>({ resolver: zodResolver(agencySchema), defaultValues: initial });

  function onSubmit(values: AgencyInput) {
    startTransition(async () => {
      try {
        const result = await saveAgencyProfile(values);
        if (result.ok) {
          toast.success(result.message);
          form.reset(values);
          return;
        }
        toast.error(result.error);
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof AgencyInput, { message });
        }
      } catch {
        toast.error("Network error — please try again.");
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <FormField
          control={form.control}
          name="logo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Logo</FormLabel>
              <LogoField
                value={field.value}
                onChange={(logo) => form.setValue("logo", logo, { shouldDirty: true, shouldValidate: true })}
                disabled={pending}
              />
              <FormDescription>Square images work best. JPG, PNG or WebP, up to 10 MB.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Agency name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Al-Noor Estate & Builders" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Office phone</FormLabel>
              <FormControl>
                <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="042-35123456" {...field} />
              </FormControl>
              <FormDescription>Shown on your public profile. Leave empty to show your own number.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>About the agency</FormLabel>
              <FormControl>
                <Textarea
                  rows={6}
                  maxLength={2000}
                  placeholder="Areas you cover, years in business, the kind of properties you specialise in…"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || !form.formState.isDirty}>
            {pending && <Loader2Icon className="animate-spin" />}
            Save profile
          </Button>
          {profileHref && (
            <Button asChild variant="outline">
              <Link href={profileHref} target="_blank">
                <ExternalLinkIcon />
                View public profile
              </Link>
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}
