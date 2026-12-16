import { ArrowUpRightIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import { SectionHeader } from "@/components/home/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getListingCountsByCity } from "@/lib/queries/properties";

import faisalabadPhoto from "../../../public/cities/faisalabad.webp";
import islamabadPhoto from "../../../public/cities/islamabad.webp";
import karachiPhoto from "../../../public/cities/karachi.webp";
import lahorePhoto from "../../../public/cities/lahore.webp";
import multanPhoto from "../../../public/cities/multan.webp";
import rawalpindiPhoto from "../../../public/cities/rawalpindi.webp";

/** Photos are stored in public/cities and are free to use under the Unsplash License. */
const POPULAR_CITIES: { name: string; tagline: string; photo: StaticImageData; alt: string }[] = [
  {
    name: "Lahore",
    tagline: "DHA, Bahria Town, Gulberg",
    photo: lahorePhoto, // Shazaf Zafar, unsplash.com/photos/Mxqf5YycXug
    alt: "Badshahi Mosque, Lahore",
  },
  {
    name: "Karachi",
    tagline: "Clifton, DHA, Gulshan-e-Iqbal",
    photo: karachiPhoto, // Kashif Afridi, unsplash.com/photos/nKPdh0MZaBU
    alt: "Mazar-e-Quaid, Karachi",
  },
  {
    name: "Islamabad",
    tagline: "F-7, E-11, Bahria Enclave",
    photo: islamabadPhoto, // Jalal Ajmal, unsplash.com/photos/TlRyKhjJ9mc
    alt: "Faisal Mosque, Islamabad",
  },
  {
    name: "Rawalpindi",
    tagline: "Bahria Town, Saddar",
    photo: rawalpindiPhoto, // Rehan Khan, unsplash.com/photos/ZJXUJItD4hc
    alt: "Jamia Masjid, Rawalpindi",
  },
  {
    name: "Faisalabad",
    tagline: "Canal Road, Madina Town",
    photo: faisalabadPhoto, // Faisal Mehmood, unsplash.com/photos/IoCebcb9RGc
    alt: "Clock Tower (Ghanta Ghar), Faisalabad",
  },
  {
    name: "Multan",
    tagline: "DHA, Gulgasht Colony",
    photo: multanPhoto, // Shairyar Khan, unsplash.com/photos/Up4O1Og4FKg
    alt: "Shrine of Shah Rukn-e-Alam, Multan",
  },
];

const TITLE = "Popular cities";
const DESCRIPTION = "Explore property in Pakistan's most in-demand cities.";

export async function PopularCities() {
  const counts = await getListingCountsByCity();

  return (
    <section className="bg-muted/50">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
        <SectionHeader title={TITLE} description={DESCRIPTION} />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {POPULAR_CITIES.map((city) => {
            const count = counts[city.name] ?? 0;
            return (
              <Link
                key={city.name}
                href={`/properties?city=${encodeURIComponent(city.name)}`}
                className="group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-xl bg-slate-800 p-4 text-white shadow-sm transition-shadow hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:p-6"
              >
                <Image
                  src={city.photo}
                  alt={city.alt}
                  fill
                  placeholder="blur"
                  sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, 50vw"
                  className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                />
                <ArrowUpRightIcon
                  aria-hidden
                  className="absolute top-4 right-4 size-5 opacity-0 drop-shadow transition-opacity group-hover:opacity-100"
                />
                <h3 className="text-lg font-bold sm:text-2xl">{city.name}</h3>
                <p className="hidden text-sm text-white/85 sm:block">{city.tagline}</p>
                <p className="mt-1 text-xs font-medium text-white sm:text-sm">
                  {count > 0 ? `${count} ${count === 1 ? "property" : "properties"}` : "Coming soon"}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function PopularCitiesSkeleton() {
  return (
    <section className="bg-muted/50" aria-busy="true">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
        <SectionHeader title={TITLE} description={DESCRIPTION} />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {POPULAR_CITIES.map((city) => (
            <Skeleton key={city.name} className="aspect-[4/3] rounded-xl" />
          ))}
        </div>
      </div>
    </section>
  );
}
