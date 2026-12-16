import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { CITIES, SITE_NAME, SUPPORT_EMAIL } from "@/lib/constants";

const FOOTER_COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Buy property", href: "/properties?purpose=SALE" },
      { label: "Rent property", href: "/properties?purpose=RENT" },
      { label: "Plots", href: "/properties?type=PLOT" },
      { label: "Commercial", href: "/properties?type=COMMERCIAL" },
      { label: "Projects", href: "/projects" },
    ],
  },
  {
    title: "Popular cities",
    links: CITIES.slice(0, 5).map((city) => ({
      label: `Property in ${city}`,
      href: `/properties?city=${encodeURIComponent(city)}`,
    })),
  },
  {
    title: "For agents",
    links: [
      { label: "Post a property", href: "/dashboard/properties/new" },
      { label: "My listings", href: "/dashboard/properties" },
      { label: "Create account", href: "/register" },
    ],
  },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            Pakistan&apos;s trusted marketplace to buy, sell and rent houses, plots, flats and
            commercial property — from verified agents across the country.
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <MapPinIcon className="size-4 text-primary" />
              Gulberg III, Lahore, Pakistan
            </li>
            <li className="flex items-center gap-2">
              <PhoneIcon className="size-4 text-primary" />
              <a href="tel:+924211111111" className="hover:text-foreground">
                042-111-111-111
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MailIcon className="size-4 text-primary" />
              <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-foreground">
                {SUPPORT_EMAIL}
              </a>
            </li>
          </ul>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <div key={column.title}>
            <h3 className="mb-3 text-sm font-semibold">{column.title}</h3>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {year} {SITE_NAME}. All rights reserved.
          </p>
          <p>Prices shown in PKR. Listings are posted by agents and verified by our team.</p>
        </div>
      </div>
    </footer>
  );
}
