import { ArrowRightIcon, EyeIcon, HouseIcon, InboxIcon, MessageSquareIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DailyChart } from "@/components/dashboard/daily-chart";
import { LISTING_ROLES, requirePageRole } from "@/lib/auth-guard";
import { getAgentOverview } from "@/lib/queries/dashboard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  href,
  highlight = false,
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof HouseIcon;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "block rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-muted/40",
        highlight && "border-primary/40",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="size-4 text-primary" />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value.toLocaleString("en-PK")}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </Link>
  );
}

export default async function DashboardOverviewPage() {
  // Re-checked here as well as in the layout (layouts don't re-run on client navigation).
  const user = await requirePageRole(LISTING_ROLES, "/dashboard");
  const overview = await getAgentOverview(user.id);
  const { listings, inquiries } = overview;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Total listings"
          value={listings.total}
          hint={`${listings.live} live · ${listings.pending} pending${listings.rejected > 0 ? ` · ${listings.rejected} rejected` : ""}${listings.sold > 0 ? ` · ${listings.sold} sold` : ""}`}
          icon={HouseIcon}
          href="/dashboard/properties"
        />
        <StatTile
          label="Total views"
          value={overview.totalViews}
          hint={`${overview.views30.toLocaleString("en-PK")} in the last 30 days`}
          icon={EyeIcon}
          href="/dashboard/properties"
        />
        <StatTile
          label="Total inquiries"
          value={inquiries.total}
          hint={`${inquiries.last30} in the last 30 days`}
          icon={MessageSquareIcon}
          href="/dashboard/leads"
        />
        <StatTile
          label="New leads"
          value={inquiries.new}
          hint={inquiries.new > 0 ? "Waiting for your reply" : "You're all caught up"}
          icon={InboxIcon}
          href="/dashboard/leads?status=NEW"
          highlight={inquiries.new > 0}
        />
      </div>

      {/* Three measures on different scales → three charts on the same 30-day axis, never one dual-axis chart. */}
      <div className="grid gap-4 lg:grid-cols-3">
        <DailyChart
          title="Inquiries per day"
          unit="inquiries"
          kind="column"
          data={overview.series.inquiries}
          total={inquiries.last30}
        />
        <DailyChart
          title="Views per day"
          unit="views"
          kind="area"
          data={overview.series.views}
          total={overview.views30}
        />
        <DailyChart
          title="New listings per day"
          unit="listings"
          kind="column"
          data={overview.series.listings}
          total={overview.series.listings.reduce((sum, p) => sum + p.value, 0)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Days are in Pakistan time. Daily views are recorded from now on; older views only count towards the total.
      </p>

      {inquiries.new > 0 && (
        <Link
          href="/dashboard/leads?status=NEW"
          className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent p-4 text-sm text-accent-foreground transition-colors hover:bg-accent/70"
        >
          <span>
            You have {inquiries.new} new {inquiries.new === 1 ? "lead" : "leads"} waiting for a reply.
          </span>
          <span className="flex items-center gap-1 font-medium">
            Open leads <ArrowRightIcon className="size-4" />
          </span>
        </Link>
      )}
    </div>
  );
}
