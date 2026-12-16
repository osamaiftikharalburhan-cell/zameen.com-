"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Children, useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Lightweight horizontal slider using native CSS scroll-snap
 * (touch/swipe works out of the box on mobile). Children are server-rendered cards.
 */
export function PropertySlider({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateButtons();
    el.addEventListener("scroll", updateButtons, { passive: true });
    window.addEventListener("resize", updateButtons);
    return () => {
      el.removeEventListener("scroll", updateButtons);
      window.removeEventListener("resize", updateButtons);
    };
  }, [updateButtons]);

  function scrollByPage(direction: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-2"
      >
        {Children.map(children, (child) => (
          <div className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] xl:w-[calc(25%-15px)]">
            {child}
          </div>
        ))}
      </div>

      <div className="mt-4 hidden justify-end gap-2 sm:flex">
        <Button
          variant="outline"
          size="icon"
          onClick={() => scrollByPage(-1)}
          disabled={!canPrev}
          aria-label="Previous properties"
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => scrollByPage(1)}
          disabled={!canNext}
          aria-label="Next properties"
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  );
}
