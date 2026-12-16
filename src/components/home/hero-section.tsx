import Link from "next/link";

import { HeroSearch } from "@/components/home/hero-search";

const QUICK_SEARCHES = [
  { label: "Houses in Lahore", href: "/properties?purpose=SALE&type=HOUSE&city=Lahore" },
  { label: "Plots in Islamabad", href: "/properties?purpose=SALE&type=PLOT&city=Islamabad" },
  { label: "Flats for rent in Karachi", href: "/properties?purpose=RENT&type=FLAT&city=Karachi" },
  { label: "Commercial", href: "/properties?type=COMMERCIAL" },
];

export function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-primary text-primary-foreground">
      {/* Decorative background: soft glow + subtle grid */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,oklch(1_0_0/0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,oklch(0_0_0/0.25),transparent_60%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,oklch(1_0_0/0.06)_1px,transparent_1px),linear-gradient(to_bottom,oklch(1_0_0/0.06)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />

      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pt-14 pb-16 text-center sm:pt-20 sm:pb-24">
        <span className="mb-4 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
          Verified listings across Pakistan
        </span>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
          Find your next home, plot or investment
        </h1>
        <p className="mt-4 max-w-2xl text-base text-pretty text-primary-foreground/85 sm:text-lg">
          Search houses, flats, plots and commercial property for sale and rent in Lahore,
          Karachi, Islamabad and more.
        </p>

        <div className="mt-8 w-full max-w-5xl sm:mt-10">
          <HeroSearch />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-primary-foreground/75">Popular:</span>
          {QUICK_SEARCHES.map((q) => (
            <Link
              key={q.label}
              href={q.href}
              className="rounded-full border border-white/25 px-3 py-1 transition-colors hover:bg-white/15"
            >
              {q.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
