"use client";

import { Building2Icon, FlagIcon, HouseIcon, LayoutDashboardIcon, PackageIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type AdminNavProps = { pendingCount: number; openReportCount: number };

export function AdminNav({ pendingCount, openReportCount }: AdminNavProps) {
  const pathname = usePathname();
  const links = [
    { href: "/admin", label: "Overview", icon: LayoutDashboardIcon, exact: true, count: 0 },
    { href: "/admin/properties", label: "Listings", icon: HouseIcon, exact: false, count: pendingCount },
    { href: "/admin/projects", label: "Projects", icon: Building2Icon, exact: false, count: 0 },
    { href: "/admin/users", label: "Users", icon: UsersIcon, exact: false, count: 0 },
    { href: "/admin/reports", label: "Reports", icon: FlagIcon, exact: false, count: openReportCount },
    { href: "/admin/packages", label: "Packages", icon: PackageIcon, exact: false, count: 0 },
  ];

  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-1 rounded-lg bg-muted p-1">
        {links.map(({ href, label, icon: Icon, exact, count }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {label}
              {count > 0 && (
                <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
                  {count > 99 ? "99+" : count}
                  <span className="sr-only"> waiting</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
