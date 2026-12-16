"use client";

import type { Role } from "@prisma/client";
import {
  BellIcon,
  HeartIcon,
  MessageSquareIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  PlusIcon,
  ShieldIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Logo } from "@/components/layout/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { logoutAction } from "@/lib/auth-actions";
import { MAIN_NAV } from "@/lib/constants";

type MobileNavUser = { name: string; email: string; role: Role };

const ROLE_LABELS: Record<Role, string> = { BUYER: "Buyer", AGENT: "Agent", ADMIN: "Admin" };

const linkClass =
  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground";

export function MobileNav({ user }: { user: MobileNavUser | null }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      await logoutAction();
      setOpen(false);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <MenuIcon className="size-5" />
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="w-[85%] gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b p-4">
          <SheetClose asChild>
            <Logo className="w-fit" />
          </SheetClose>
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Main navigation</SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
          {user && (
            <div className="rounded-lg bg-muted p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-medium">{user.name}</p>
                <Badge variant="secondary" className="bg-background">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </div>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          )}

          <nav aria-label="Main" className="flex flex-col gap-1">
            {MAIN_NAV.map((item) => (
              <SheetClose asChild key={item.label}>
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              </SheetClose>
            ))}
          </nav>

          {user && (
            <nav aria-label="Account" className="flex flex-col gap-1 border-t pt-4">
              {(user.role === "AGENT" || user.role === "ADMIN") && (
                <SheetClose asChild>
                  <Link href="/dashboard" className={linkClass}>
                    <LayoutDashboardIcon />
                    Dashboard
                  </Link>
                </SheetClose>
              )}
              {user.role === "ADMIN" && (
                <SheetClose asChild>
                  <Link href="/admin" className={linkClass}>
                    <ShieldIcon />
                    Admin panel
                  </Link>
                </SheetClose>
              )}
              <SheetClose asChild>
                <Link href="/favorites" className={linkClass}>
                  <HeartIcon />
                  Favorites
                </Link>
              </SheetClose>
              <SheetClose asChild>
                <Link href="/my-inquiries" className={linkClass}>
                  <MessageSquareIcon />
                  My inquiries
                </Link>
              </SheetClose>
              <SheetClose asChild>
                <Link href="/notifications" className={linkClass}>
                  <BellIcon />
                  Notifications
                </Link>
              </SheetClose>
            </nav>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t p-4">
          <SheetClose asChild>
            <Button asChild>
              <Link href="/dashboard/properties/new">
                <PlusIcon />
                Post Property
              </Link>
            </Button>
          </SheetClose>

          {user ? (
            <Button variant="outline" onClick={handleLogout} disabled={isPending}>
              <LogOutIcon />
              {isPending ? "Logging out…" : "Log out"}
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <SheetClose asChild>
                <Button asChild variant="outline">
                  <Link href="/login">Log in</Link>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button asChild variant="secondary">
                  <Link href="/register">Register</Link>
                </Button>
              </SheetClose>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
