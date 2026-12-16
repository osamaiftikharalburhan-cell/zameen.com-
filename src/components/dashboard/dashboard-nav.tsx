"use client";

import { Building2Icon, CreditCardIcon, InboxIcon, LayoutDashboardIcon, ListIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboardIcon, exact: true },
  { href: "/dashboard/properties", label: "My properties", icon: ListIcon, exact: true },
  { href: "/dashboard/leads", label: "Leads", icon: InboxIcon, exact: false },
  { href: "/dashboard/agency", label: "Agency profile", icon: Building2Icon, exact: false },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCardIcon, exact: false },
  { href: "/dashboard/properties/new", label: "Add property", icon: PlusIcon, exact: true },
];

export function DashboardNav({ newLeads = 0 }: { newLeads?: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-1 rounded-lg bg-muted p-1">
        {LINKS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {label}
              {href === "/dashboard/leads" && newLeads > 0 && (
                <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
                  {newLeads > 99 ? "99+" : newLeads}
                  <span className="sr-only"> new</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
