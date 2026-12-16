"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getAdmin, type CurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import {
  idSchema,
  packageSchema,
  rejectReasonSchema,
  roleSchema,
  type PackageInput,
} from "@/lib/validations/admin";
import { projectSchema, slugify, type ProjectInput } from "@/lib/validations/project";

/**
 * Admin-only server actions. Every action re-checks the ADMIN role in the
 * database (via `getAdmin`) before touching anything — never trust the JWT
 * or the fact that the button was only shown to admins.
 */

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function fail(error: string, fieldErrors?: Record<string, string>): AdminActionResult {
  return { ok: false, error, ...(fieldErrors ? { fieldErrors } : {}) };
}

function done(message: string): AdminActionResult {
  // Every admin page reads fresh data; refresh all of them after any change.
  revalidatePath("/admin", "layout");
  return { ok: true, message };
}

async function asAdmin(run: (admin: CurrentUser) => Promise<AdminActionResult>): Promise<AdminActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail("Only admins can do this. Please log in again.");
  try {
    return await run(admin);
  } catch (error) {
    console.error("[admin-action]", error);
    return fail("Something went wrong. Please try again.");
  }
}

function firstIssues(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in fieldErrors)) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

// ─────────────────────────────────────────────────────────────
// Listings
// ─────────────────────────────────────────────────────────────

export async function approveProperty(propertyId: string): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(propertyId);
    if (!id.success) return fail("Invalid listing.");

    const property = await prisma.property.findUnique({
      where: { id: id.data },
      select: { id: true, title: true, status: true, ownerId: true },
    });
    if (!property) return fail("This listing no longer exists.");
    if (property.status === "APPROVED") return done("This listing is already live.");
    if (property.status === "SOLD") return fail("Sold listings can't be approved.");

    await prisma.$transaction([
      prisma.property.update({ where: { id: property.id }, data: { status: "APPROVED" } }),
      prisma.notification.create({
        data: {
          userId: property.ownerId,
          title: "Listing approved",
          body: `"${property.title}" has been approved and is now live on the site.`,
          link: `/properties/${property.id}`,
        },
      }),
    ]);
    return done("Listing approved. The agent has been notified.");
  });
}

/**
 * Rejects a pending or live listing with a reason, tells the agent why, and
 * closes any open reports on it (used by both the queue and the reports page).
 */
export async function rejectProperty(propertyId: string, reason: string): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(propertyId);
    if (!id.success) return fail("Invalid listing.");
    const parsedReason = rejectReasonSchema.safeParse(reason);
    if (!parsedReason.success) {
      return fail("Please fix the highlighted fields.", { reason: parsedReason.error.issues[0]?.message ?? "Invalid reason" });
    }

    const property = await prisma.property.findUnique({
      where: { id: id.data },
      select: { id: true, title: true, status: true, ownerId: true },
    });
    if (!property) return fail("This listing no longer exists.");
    if (property.status === "REJECTED") return fail("This listing is already rejected.");
    if (property.status === "SOLD") return fail("Sold listings can't be rejected.");

    const [, , closed] = await prisma.$transaction([
      prisma.property.update({ where: { id: property.id }, data: { status: "REJECTED" } }),
      prisma.notification.create({
        data: {
          userId: property.ownerId,
          title: "Listing rejected",
          link: `/dashboard/properties/${property.id}/edit`,
          body: `"${property.title}" was rejected by our team. Reason: ${parsedReason.data} — You can edit the listing to fix this and it will be reviewed again.`,
        },
      }),
      prisma.propertyReport.updateMany({
        where: { propertyId: property.id, status: "OPEN" },
        data: { status: "RESOLVED" },
      }),
    ]);

    return done(
      closed.count > 0
        ? `Listing rejected, ${closed.count} open ${closed.count === 1 ? "report" : "reports"} resolved. The agent has been notified.`
        : "Listing rejected. The agent has been notified.",
    );
  });
}

export async function setPropertyVerified(propertyId: string, verified: boolean): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(propertyId);
    if (!id.success || typeof verified !== "boolean") return fail("Invalid request.");

    const { count } = await prisma.property.updateMany({
      where: { id: id.data },
      data: { isVerified: verified },
    });
    if (count === 0) return fail("This listing no longer exists.");
    return done(verified ? "Listing marked as verified." : "Verified badge removed from listing.");
  });
}

// ─────────────────────────────────────────────────────────────
// Users
// ─────────────────────────────────────────────────────────────

export async function setUserVerified(userId: string, verified: boolean): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(userId);
    if (!id.success || typeof verified !== "boolean") return fail("Invalid request.");

    const { count } = await prisma.user.updateMany({ where: { id: id.data }, data: { isVerified: verified } });
    if (count === 0) return fail("This user no longer exists.");
    return done(verified ? "User marked as verified." : "Verified badge removed from user.");
  });
}

export async function setUserBlocked(userId: string, blocked: boolean): Promise<AdminActionResult> {
  return asAdmin(async (admin) => {
    const id = idSchema.safeParse(userId);
    if (!id.success || typeof blocked !== "boolean") return fail("Invalid request.");
    if (id.data === admin.id) return fail("You can't block your own account.");

    const { count } = await prisma.user.updateMany({ where: { id: id.data }, data: { isBlocked: blocked } });
    if (count === 0) return fail("This user no longer exists.");
    return done(blocked ? "User blocked. They can no longer log in." : "User unblocked.");
  });
}

export async function setUserRole(userId: string, role: string): Promise<AdminActionResult> {
  return asAdmin(async (admin) => {
    const id = idSchema.safeParse(userId);
    const parsedRole = roleSchema.safeParse(role);
    if (!id.success || !parsedRole.success) return fail("Invalid request.");
    // Prevents an admin from accidentally locking themselves out of the panel.
    if (id.data === admin.id) return fail("You can't change your own role.");

    const { count } = await prisma.user.updateMany({ where: { id: id.data }, data: { role: parsedRole.data } });
    if (count === 0) return fail("This user no longer exists.");
    return done(`Role changed to ${parsedRole.data.toLowerCase()}.`);
  });
}

// ─────────────────────────────────────────────────────────────
// Reports
// ─────────────────────────────────────────────────────────────

/** Marks every open report on a listing as resolved (the listing stays as it is). */
export async function resolvePropertyReports(propertyId: string): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(propertyId);
    if (!id.success) return fail("Invalid listing.");

    const { count } = await prisma.propertyReport.updateMany({
      where: { propertyId: id.data, status: "OPEN" },
      data: { status: "RESOLVED" },
    });
    if (count === 0) return fail("There are no open reports on this listing.");
    return done(`${count} ${count === 1 ? "report" : "reports"} marked as resolved.`);
  });
}

// ─────────────────────────────────────────────────────────────
// Packages
// ─────────────────────────────────────────────────────────────

function isUniqueNameError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createPackage(input: PackageInput): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const parsed = packageSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", firstIssues(parsed.error));

    try {
      await prisma.package.create({ data: parsed.data });
    } catch (error) {
      if (isUniqueNameError(error)) {
        return fail("Please fix the highlighted fields.", { name: "A package with this name already exists." });
      }
      throw error;
    }
    return done(`Package "${parsed.data.name}" created.`);
  });
}

export async function updatePackage(packageId: string, input: PackageInput): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(packageId);
    if (!id.success) return fail("Invalid package.");
    const parsed = packageSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", firstIssues(parsed.error));

    try {
      const { count } = await prisma.package.updateMany({ where: { id: id.data }, data: parsed.data });
      if (count === 0) return fail("This package no longer exists.");
    } catch (error) {
      if (isUniqueNameError(error)) {
        return fail("Please fix the highlighted fields.", { name: "A package with this name already exists." });
      }
      throw error;
    }
    return done(`Package "${parsed.data.name}" updated.`);
  });
}

export async function setPackageActive(packageId: string, active: boolean): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(packageId);
    if (!id.success || typeof active !== "boolean") return fail("Invalid request.");

    const { count } = await prisma.package.updateMany({ where: { id: id.data }, data: { isActive: active } });
    if (count === 0) return fail("This package no longer exists.");
    return done(active ? "Package activated." : "Package deactivated. Agents can no longer buy it.");
  });
}

export async function deletePackage(packageId: string): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(packageId);
    if (!id.success) return fail("Invalid package.");

    const pkg = await prisma.package.findUnique({
      where: { id: id.data },
      select: { name: true, _count: { select: { subscriptions: true } } },
    });
    if (!pkg) return fail("This package no longer exists.");
    // Subscriptions reference the package (onDelete: Restrict), so keep their history intact.
    if (pkg._count.subscriptions > 0) {
      return fail(
        `"${pkg.name}" has ${pkg._count.subscriptions} ${pkg._count.subscriptions === 1 ? "subscription" : "subscriptions"} and can't be deleted. Deactivate it instead.`,
      );
    }

    await prisma.package.delete({ where: { id: id.data } });
    return done(`Package "${pkg.name}" deleted.`);
  });
}

// ─────────────────────────────────────────────────────────────
// Projects
// ─────────────────────────────────────────────────────────────

const SLUG_TAKEN = { slug: "Another project already uses this link. Choose a different one." };

/** Validates the form and turns it into database values (BigInt price, generated slug). */
function toProjectData(input: ProjectInput) {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, result: fail("Please fix the highlighted fields.", firstIssues(parsed.error)) };
  }
  const { startingPrice, paymentPlan, ...rest } = parsed.data;
  const slug = rest.slug || slugify(rest.name);
  if (!slug) {
    return {
      ok: false as const,
      result: fail("Please fix the highlighted fields.", { slug: "Enter a link using English letters or numbers." }),
    };
  }
  return {
    ok: true as const,
    data: { ...rest, slug, startingPrice: BigInt(startingPrice), paymentPlan: paymentPlan || null },
  };
}

export async function createProject(input: ProjectInput): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const project = toProjectData(input);
    if (!project.ok) return project.result;

    try {
      await prisma.project.create({ data: project.data });
    } catch (error) {
      if (isUniqueNameError(error)) return fail("Please fix the highlighted fields.", SLUG_TAKEN);
      throw error;
    }
    return done(`Project "${project.data.name}" created.`);
  });
}

export async function updateProject(projectId: string, input: ProjectInput): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(projectId);
    if (!id.success) return fail("Invalid project.");
    const project = toProjectData(input);
    if (!project.ok) return project.result;

    try {
      const { count } = await prisma.project.updateMany({ where: { id: id.data }, data: project.data });
      if (count === 0) return fail("This project no longer exists.");
    } catch (error) {
      if (isUniqueNameError(error)) return fail("Please fix the highlighted fields.", SLUG_TAKEN);
      throw error;
    }
    return done(`Project "${project.data.name}" updated.`);
  });
}

export async function deleteProject(projectId: string): Promise<AdminActionResult> {
  return asAdmin(async () => {
    const id = idSchema.safeParse(projectId);
    if (!id.success) return fail("Invalid project.");

    const { count } = await prisma.project.deleteMany({ where: { id: id.data } });
    if (count === 0) return fail("This project no longer exists.");
    return done("Project deleted.");
  });
}
