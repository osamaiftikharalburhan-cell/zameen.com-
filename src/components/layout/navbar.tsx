import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { auth } from "@/auth";
import { Logo } from "@/components/layout/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import { MAIN_NAV } from "@/lib/constants";
import { getUnreadCount } from "@/lib/queries/notifications";

export async function Navbar() {
  const session = await auth();
  const user = session?.user;
  const unread = user?.id ? await getUnreadCount(user.id) : 0;

  const mobileUser = user
    ? { name: user.name ?? "User", email: user.email ?? "", role: user.role }
    : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-8">
          <Logo />
          <ul className="hidden items-center gap-1 md:flex">
            {MAIN_NAV.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/dashboard/properties/new">
              <PlusIcon />
              Post Property
            </Link>
          </Button>

          {/* key: remount with the fresh server count after a navigation/refresh. */}
          {user && <NotificationBell key={unread} initialUnread={unread} />}

          <div className="hidden md:block">
            {user ? (
              <UserMenu
                name={user.name ?? "User"}
                email={user.email ?? ""}
                image={user.image ?? undefined}
                role={user.role}
              />
            ) : (
              <div className="flex items-center gap-1">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/register">Register</Link>
                </Button>
              </div>
            )}
          </div>

          <MobileNav user={mobileUser} />
        </div>
      </nav>
    </header>
  );
}
