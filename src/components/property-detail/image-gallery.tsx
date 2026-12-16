"use client";

import { ChevronLeftIcon, ChevronRightIcon, ExpandIcon, HouseIcon, ImagesIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type GalleryImage = { id: string; url: string };

const navButton =
  "absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70 focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none";

/** Swipe left/right on touch screens. */
function useSwipe(onPrev: () => void, onNext: () => void) {
  const startX = useRef<number | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      startX.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const start = startX.current;
      const end = e.changedTouches[0]?.clientX;
      startX.current = null;
      if (start === null || end === undefined) return;
      const dx = end - start;
      if (Math.abs(dx) < 50) return;
      if (dx > 0) onPrev();
      else onNext();
    },
  };
}

export function ImageGallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;

  const prev = () => setIndex((i) => (i - 1 + count) % count);
  const next = () => setIndex((i) => (i + 1) % count);
  const swipe = useSwipe(prev, next);

  if (count === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <HouseIcon className="size-12" />
          <p className="text-sm">No photos yet</p>
        </div>
      </div>
    );
  }

  const current = images[index] ?? images[0]!;

  return (
    <div className="space-y-3">
      <div
        className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-muted"
        {...swipe}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute inset-0 cursor-zoom-in focus-visible:outline-none"
          aria-label="Open photo viewer"
        >
          <Image
            src={current.url}
            alt={`${title} — photo ${index + 1} of ${count}`}
            fill
            priority
            sizes="(min-width: 1280px) 820px, (min-width: 1024px) 66vw, 100vw"
            className="object-cover"
          />
        </button>

        {count > 1 && (
          <>
            <button type="button" onClick={prev} className={cn(navButton, "left-3")} aria-label="Previous photo">
              <ChevronLeftIcon className="size-5" />
            </button>
            <button type="button" onClick={next} className={cn(navButton, "right-3")} aria-label="Next photo">
              <ChevronRightIcon className="size-5" />
            </button>
          </>
        )}

        <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
            <ImagesIcon className="size-3.5" />
            {index + 1} / {count}
          </span>
          <span className="hidden items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white sm:flex">
            <ExpandIcon className="size-3.5" />
            View all
          </span>
        </div>
      </div>

      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="list" aria-label="Photo thumbnails">
          {images.map((image, i) => (
            <button
              key={image.id}
              type="button"
              role="listitem"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 transition sm:h-20 sm:w-28",
                i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image src={image.url} alt="" fill sizes="112px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="flex h-[100dvh] w-screen max-w-none flex-col gap-0 rounded-none border-none bg-black/95 p-0 text-white sm:max-w-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") prev();
            if (e.key === "ArrowRight") next();
          }}
        >
          <div className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <DialogTitle className="truncate text-base font-medium text-white">{title}</DialogTitle>
              <DialogDescription className="text-sm text-white/70">
                Photo {index + 1} of {count}
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none"
              aria-label="Close photo viewer"
            >
              <XIcon className="size-5" />
            </button>
          </div>

          <div className="relative min-h-0 flex-1" {...swipe}>
            <Image
              key={current.id}
              src={current.url}
              alt={`${title} — photo ${index + 1} of ${count}`}
              fill
              sizes="100vw"
              className="object-contain"
            />
            {count > 1 && (
              <>
                <button type="button" onClick={prev} className={cn(navButton, "left-4")} aria-label="Previous photo">
                  <ChevronLeftIcon className="size-6" />
                </button>
                <button type="button" onClick={next} className={cn(navButton, "right-4")} aria-label="Next photo">
                  <ChevronRightIcon className="size-6" />
                </button>
              </>
            )}
          </div>

          {count > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto p-4">
              {images.map((image, i) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show photo ${i + 1}`}
                  className={cn(
                    "relative h-12 w-16 shrink-0 overflow-hidden rounded border-2 transition",
                    i === index ? "border-white" : "border-transparent opacity-50 hover:opacity-100",
                  )}
                >
                  <Image src={image.url} alt="" fill sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
