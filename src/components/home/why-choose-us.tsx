import {
  BadgeCheckIcon,
  HandshakeIcon,
  MapPinnedIcon,
  ShieldCheckIcon,
  type LucideIcon,
} from "lucide-react";

import { SectionHeader } from "@/components/home/section-header";

const REASONS: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: BadgeCheckIcon,
    title: "Verified listings",
    description:
      "Every listing is reviewed by our team before it goes live, so you see real properties at real prices.",
  },
  {
    icon: HandshakeIcon,
    title: "Trusted agents",
    description:
      "Connect directly with registered agents and agencies who know your city inside out.",
  },
  {
    icon: MapPinnedIcon,
    title: "Nationwide coverage",
    description:
      "From DHA Lahore to Clifton Karachi and Bahria Islamabad — search across all major cities.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Safe & transparent",
    description:
      "Clear prices in PKR, accurate areas in Marla, Kanal and Sq. Ft., and no hidden charges.",
  },
];

export function WhyChooseUs() {
  return (
    <section className="bg-muted/50">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
        <SectionHeader
          title="Why choose us"
          description="Buying, selling or renting property should be simple. Here's how we make it easier."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-xl border bg-card p-6 shadow-xs">
              <span className="mb-4 flex size-12 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-6" />
              </span>
              <h3 className="mb-2 font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
