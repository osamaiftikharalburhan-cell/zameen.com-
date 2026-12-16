"use client";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  GripVerticalIcon,
  ImagePlusIcon,
  Loader2Icon,
  StarIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ACCEPTED_IMAGE_TYPES as ACCEPTED_TYPES,
  checkImageFile,
  getUploadSignature as getSignature,
  uploadToCloudinary,
  type UploadSignature,
} from "@/lib/cloudinary-upload";
import { MAX_PROPERTY_IMAGES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { PropertyImageInput, PropertyInput } from "@/lib/validations/property";

type UploadItem = {
  id: string;
  name: string;
  preview: string;
  progress: number;
  error?: string;
};

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

export function ImageUploader({ onUploadingChange }: { onUploadingChange: (busy: boolean) => void }) {
  const form = useFormContext<PropertyInput>();
  const images = useWatch({ control: form.control, name: "images" }) ?? [];
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dropActive, setDropActive] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeUploads = uploads.filter((u) => !u.error);
  const remaining = MAX_PROPERTY_IMAGES - images.length - activeUploads.length;

  useEffect(() => {
    onUploadingChange(activeUploads.length > 0);
  }, [activeUploads.length, onUploadingChange]);

  function setImages(next: PropertyImageInput[]) {
    form.setValue("images", next, { shouldDirty: true, shouldValidate: true });
  }

  function patchUpload(id: string, patch: Partial<UploadItem>) {
    setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  function removeUpload(id: string) {
    setUploads((list) => {
      const item = list.find((u) => u.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return list.filter((u) => u.id !== id);
    });
  }

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    if (remaining <= 0) {
      toast.error(`You can upload at most ${MAX_PROPERTY_IMAGES} photos.`);
      return;
    }

    const valid: File[] = [];
    for (const file of files) {
      const problem = await checkImageFile(file);
      if (problem) {
        toast.error(`${file.name}: ${problem}`);
      } else {
        valid.push(file);
      }
    }
    if (valid.length > remaining) {
      toast.warning(`Only ${remaining} more photo${remaining === 1 ? "" : "s"} allowed — extra files were skipped.`);
    }
    const batch = valid.slice(0, remaining);
    if (batch.length === 0) return;

    const items: UploadItem[] = batch.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      preview: URL.createObjectURL(file),
      progress: 0,
    }));
    setUploads((list) => [...list, ...items]);

    let signature: UploadSignature;
    try {
      signature = await getSignature();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      items.forEach((item) => patchUpload(item.id, { error: message }));
      toast.error(message);
      return;
    }

    await Promise.all(
      batch.map(async (file, i) => {
        const item = items[i]!;
        try {
          const uploaded = await uploadToCloudinary(file, signature, (progress) =>
            patchUpload(item.id, { progress }),
          );
          // Read the latest value — other uploads may have finished meanwhile.
          setImages([...form.getValues("images"), uploaded]);
          removeUpload(item.id);
        } catch (error) {
          patchUpload(item.id, {
            error: error instanceof Error ? error.message : "Upload failed",
          });
        }
      }),
    );
  }

  function handleTileDrop(target: number) {
    if (dragIndex !== null && dragIndex !== target) {
      setImages(move(images, dragIndex, target));
    }
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDropActive(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors",
          dropActive ? "border-primary bg-accent" : "border-border",
          remaining <= 0 && "opacity-60",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <ImagePlusIcon className="size-6" />
        </span>
        <div>
          <p className="font-medium">Drag & drop photos here</p>
          <p className="text-sm text-muted-foreground">
            JPG, PNG or WebP, up to 10 MB each · {images.length}/{MAX_PROPERTY_IMAGES} uploaded
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={remaining <= 0}
          onClick={() => inputRef.current?.click()}
        >
          Choose photos
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = ""; // allow choosing the same file again
          }}
        />
      </div>

      {(images.length > 0 || uploads.length > 0) && (
        <>
          <p className="text-sm text-muted-foreground">
            Drag photos to reorder (or use the arrows). The first photo is the cover.
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image, index) => (
              <li
                key={image.url}
                draggable
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(index));
                }}
                onDragOver={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  setOverIndex(index);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleTileDrop(index);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                className={cn(
                  "group relative aspect-[4/3] cursor-grab overflow-hidden rounded-lg border bg-muted active:cursor-grabbing",
                  dragIndex === index && "opacity-40",
                  overIndex === index && dragIndex !== index && "ring-2 ring-primary",
                )}
              >
                <Image
                  src={image.url}
                  alt={`Photo ${index + 1}`}
                  fill
                  sizes="(min-width: 1024px) 200px, (min-width: 640px) 33vw, 50vw"
                  className="pointer-events-none object-cover"
                  draggable={false}
                />
                <div className="absolute top-2 left-2 flex items-center gap-1">
                  <span className="flex size-6 items-center justify-center rounded bg-black/50 text-white">
                    <GripVerticalIcon className="size-4" />
                  </span>
                  {index === 0 && <Badge className="shadow">Cover</Badge>}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-xs"
                  className="absolute top-2 right-2 bg-white/90 text-gray-800 shadow hover:bg-white"
                  onClick={() => setImages(images.filter((_, i) => i !== index))}
                  aria-label={`Remove photo ${index + 1}`}
                >
                  <XIcon />
                </Button>
                <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-xs"
                    className="bg-white/90 text-gray-800 shadow hover:bg-white"
                    disabled={index === 0}
                    onClick={() => setImages(move(images, index, index - 1))}
                    aria-label={`Move photo ${index + 1} left`}
                  >
                    <ArrowLeftIcon />
                  </Button>
                  {index !== 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      className="bg-white/90 text-gray-800 shadow hover:bg-white"
                      onClick={() => setImages(move(images, index, 0))}
                    >
                      <StarIcon />
                      Make cover
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-xs"
                    className="bg-white/90 text-gray-800 shadow hover:bg-white"
                    disabled={index === images.length - 1}
                    onClick={() => setImages(move(images, index, index + 1))}
                    aria-label={`Move photo ${index + 1} right`}
                  >
                    <ArrowRightIcon />
                  </Button>
                </div>
              </li>
            ))}

            {uploads.map((item) => (
              <li
                key={item.id}
                className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
              >
                {/* blob: preview of a local file, so there is nothing for the optimizer to fetch. */}
                <Image src={item.preview} alt="" fill unoptimized sizes="200px" className="object-cover opacity-50" />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
                  {item.error ? (
                    <>
                      <TriangleAlertIcon className="size-5 text-destructive" />
                      <p className="line-clamp-2 text-xs font-medium text-destructive">{item.error}</p>
                      <Button type="button" size="xs" variant="secondary" onClick={() => removeUpload(item.id)}>
                        Dismiss
                      </Button>
                    </>
                  ) : (
                    <>
                      <Loader2Icon className="size-5 animate-spin text-primary" />
                      <div className="h-1.5 w-3/4 overflow-hidden rounded-full bg-background/80">
                        <div className="h-full bg-primary transition-all" style={{ width: `${item.progress}%` }} />
                      </div>
                      <p className="text-xs font-medium">{item.progress}%</p>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
