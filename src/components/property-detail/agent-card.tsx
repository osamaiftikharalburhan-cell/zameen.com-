import { BadgeCheckIcon, Building2Icon, CalendarCheckIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/constants";
import type { PropertyDetail } from "@/lib/queries/properties";

type AgentCardProps = {
  agent: PropertyDetail["owner"];
  /** Pre-filled WhatsApp message. */
  whatsappText: string;
  /** "#inquiry" when logged in, otherwise the login page with a callback. */
  requestVisitHref: string;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** "+923211234567" → "0321-1234567" (how numbers are written locally). */
function formatLocalPhone(phone: string): string {
  const match = /^\+92(3\d{2})(\d{7})$/.exec(phone);
  return match ? `0${match[1]}-${match[2]}` : phone;
}

const memberSince = new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric" });

export function AgentCard({ agent, whatsappText, requestVisitHref }: AgentCardProps) {
  const phoneDigits = agent.phone?.replace(/\D/g, "") ?? "";

  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <p className="mb-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">Listed by</p>

      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
        >
          {initials(agent.name)}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 font-semibold">
            <span className="truncate">{agent.name}</span>
            {agent.isVerified && (
              <Badge variant="outline" className="border-primary/30 text-primary">
                <BadgeCheckIcon />
                Verified
              </Badge>
            )}
          </p>
          {agent.agencyName && (
            <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
              <Building2Icon className="size-3.5 shrink-0" />
              {agent.agencyName}
            </p>
          )}
          {agent.profileHref && (
            <Link href={agent.profileHref} className="text-sm font-medium text-primary hover:underline">
              View profile &amp; all listings
            </Link>
          )}
          <p className="text-xs text-muted-foreground">
            Member since {memberSince.format(agent.createdAt)} · {agent.activeListings} active{" "}
            {agent.activeListings === 1 ? "listing" : "listings"}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-2">
        {agent.phone ? (
          <div className="grid grid-cols-2 gap-2">
            <Button asChild>
              <a href={`tel:${agent.phone}`} aria-label={`Call ${agent.name} on ${formatLocalPhone(agent.phone)}`}>
                <PhoneIcon />
                Call
              </a>
            </Button>
            <Button asChild className="bg-[#25D366] text-white hover:bg-[#1ebe5b]">
              <a
                href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircleIcon />
                WhatsApp
              </a>
            </Button>
          </div>
        ) : (
          <p className="rounded-md bg-muted px-3 py-2 text-center text-sm text-muted-foreground">
            Phone number not available — send a message below.
          </p>
        )}
        <Button asChild variant="outline">
          <Link href={requestVisitHref}>
            <CalendarCheckIcon />
            Request a Visit
          </Link>
        </Button>
      </div>

      {agent.phone && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {formatLocalPhone(agent.phone)} · Mention {SITE_NAME} when you call
        </p>
      )}
    </div>
  );
}
