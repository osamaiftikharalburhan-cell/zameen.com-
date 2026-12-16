"use client";

import { ImagePlusIcon, Loader2Icon, XIcon } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  ACCEPTED_IMAGE_TYPES,
  checkImageFile,
  getUploadSignature,
  uploadToCloudinary,
} from "@/lib/cloudinary-upload";

type ProjectPhotosFieldProps = {
  /** Photo URLs, in display order. */
  value: string[];
  onChange: (urls: string[]) => void;
  max: number;
  /** "Cover photo" / "Gallery photo", used for labels. */
  label: string;
  disabled: boolean;
  onUploadingChange: (uploading: boolean) => void;
};

/** Uploads photos straight to Cloudinary and keeps a list of their URLs. */
export function ProjectPhotosField({
  value,
  onChange,
  max,
  label,
  disabled,
  onUploadingChange,
}: ProjectPhotosFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const uploading = progress !== null;
  const remaining = max - value.length;

  async function handleFiles(fileList: FileList | null) {
    const files = [...(fileList ?? [])];
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;
    if (files.length > remaining) toast.error(`Only ${remaining} more can be added. The rest were skipped.`);

    const batch = files.slice(0, remaining);
    const uploaded: string[] = [];
    setProgress("Uploading…");
    onUploadingChange(true);
    try {
      const signature = await getUploadSignature();
      for (const [i, file] of batch.entries()) {
        const problem = await checkImageFile(file);
        if (problem) {
          toast.error(`${file.name}: ${problem}`);
          continue;
        }
        const prefix = batch.length > 1 ? `${i + 1} of ${batch.length}: ` : "";
        const image = await uploadToCloudinary(file, signature, (percent) => setProgress(`${prefix}${percent}%`));
        uploaded.push(image.url);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed. Please try again.");
    } finally {
      // Keep the photos that did upload, even if a later one failed.
      if (uploaded.length > 0) onChange([...value, ...uploaded]);
      setProgress(null);
      onUploadingChange(false);
    }
  }

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {value.map((url, i) => (
            <li key={url} className="relative h-24 w-32 overflow-hidden rounded-lg border bg-muted">
              <Image src={url} alt={`${label} ${i + 1}`} fill sizes="128px" className="object-cover" />
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => onChange(value.filter((item) => item !== url))}
                aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
                className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
              >
                <XIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            multiple={max > 1}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => void handleFiles(event.target.files)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? <Loader2Icon className="animate-spin" /> : <ImagePlusIcon />}
            {progress ?? `Upload ${label.toLowerCase()}${max > 1 ? "s" : ""}`}
          </Button>
        </>
      )}
    </div>
  );
}
