import type { Role } from "@prisma/client";
import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { authConfig } from "@/auth.config";

// Edge-safe instance: reads the JWT only, no database access.
const { auth } = NextAuth(authConfig);

/** Route prefix → roles allowed. An empty array means "any logged-in user". */
const PROTECTED_ROUTES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/dashboard", roles: ["AGENT", "ADMIN"] },
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/favorites", roles: [] },
  { prefix: "/notifications", roles: [] },
  { prefix: "/my-inquiries", roles: [] },
];

const AUTH_PAGES = ["/login", "/register"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;

  // Logged-in users don't need the login/register pages.
  if (user && AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }

  const rule = PROTECTED_ROUTES.find((r) => matchesPrefix(pathname, r.prefix));
  if (!rule) return NextResponse.next();

  if (!user) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (rule.roles.length > 0 && !rule.roles.includes(user.role)) {
    return NextResponse.redirect(new URL("/unauthorized", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/favorites/:path*",
    "/notifications/:path*",
    "/my-inquiries/:path*",
    "/login",
    "/register",
  ],
};
