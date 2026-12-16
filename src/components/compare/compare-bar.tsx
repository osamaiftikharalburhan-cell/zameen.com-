"use client";

import { ArrowRightIcon, HouseIcon, PlusIcon, XIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  clearCompare,
  compareHref,
  MAX_COMPARE,
  removeFromCompare,
  useCompareItems,
} from "@/lib/compare-store";

/** Floating bar listing the properties picked for comparison. Hidden on /compare itself. */
export function CompareBar() {
  const items = useCompareItems();
  const pathname = usePathname();

  if (items.length === 0 || pathname === "/compare") return null;

  const emptySlots = MAX_COMPARE - items.length;

  return (
    <>
      {/* Spacer so the fixed bar never covers the end of the page. */}
      <div aria-hidden className="h-24" />

      <div
        role="region"
        aria-label="Properties to compare"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur supports-[backdrop-filter]:bg-background/85"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <ul className="flex min-w-0 flex-1 items-center gap-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="relative flex min-w-0 items-center gap-2 rounded-lg border bg-card p-1.5 pr-7 sm:max-w-60"
              >
                <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" fill sizes="40px" className="object-cover" />
                  ) : (
                    <HouseIcon className="m-auto mt-2.5 size-5 text-muted-foreground" />
                  )}
                </div>
                <span className="hidden truncate text-sm font-medium sm:block">{item.title}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(item.id)}
                  aria-label={`Remove ${item.title} from comparison`}
                  className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <XIcon className="size-3.5" />
                </button>
              </li>
            ))}
            {Array.from({ length: emptySlots }, (_, i) => (
              <li
                key={`empty-${i}`}
                aria-hidden
                className="hidden h-[54px] w-40 items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground md:flex"
              >
                <PlusIcon className="size-3.5" />
                Add property
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clearCompare}>
              Clear
            </Button>
            {items.length >= 2 ? (
              <Button asChild size="sm">
                <Link href={compareHref(items.map((i) => i.id))}>
                  Compare ({items.length})
                  <ArrowRightIcon />
                </Link>
              </Button>
            ) : (
              <Button size="sm" disabled>
                Add 1 more
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
