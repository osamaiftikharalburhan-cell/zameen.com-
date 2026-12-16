import "server-only";

import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type CurrentUser = { id: string; role: Role; name: string; email: string };

/**
 * The signed-in user, re-read from the database. The JWT can be stale
 * (e.g. a user was demoted, blocked or deleted), so authorization decisions use
 * the DB copy of the role, not the one in the token.
 * Blocked users are treated as logged out, so an old session loses access at once.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, name: true, email: true, isBlocked: true },
  });
  if (!user || user.isBlocked) return null;

  return { id: user.id, role: user.role, name: user.name, email: user.email };
}

/**
 * For admin server actions and API routes: the signed-in admin (role checked in
 * the database on every call), or null. Callers must return an error when null.
 */
export async function getAdmin(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}

/** For pages: redirects to login (anonymous) or /unauthorized (wrong role). */
export async function requirePageRole(roles: Role[], callbackUrl: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  if (!roles.includes(user.role)) redirect("/unauthorized");
  return user;
}

/** Owners can manage their own listings; admins can manage any listing. */
export function canManageProperty(user: CurrentUser, ownerId: string): boolean {
  return user.role === "ADMIN" || user.id === ownerId;
}

export const LISTING_ROLES: Role[] = ["AGENT", "ADMIN"];
