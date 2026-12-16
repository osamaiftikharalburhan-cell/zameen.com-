"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser, LISTING_ROLES } from "@/lib/auth-guard";
import { isOwnedCloudinaryImage, verifyUploadedImages } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { agencySchema, normalizeAgencyPhone, type AgencyInput } from "@/lib/validations/agency";

export type AgencyActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Partial<Record<keyof AgencyInput, string>> };

/**
 * Creates or updates the signed-in agent's own agency (one per agent).
 * The role is re-read from the database, and the agency is always looked up by
 * the caller's id — there's no agency id in the input to tamper with.
 */
export async function saveAgencyProfile(input: AgencyInput): Promise<AgencyActionResult> {
  const user = await getCurrentUser();
  if (!user || !LISTING_ROLES.includes(user.role)) {
    return { ok: false, error: "Please log in as an agent to edit your agency profile." };
  }

  const parsed = agencySchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof AgencyInput, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof AgencyInput | undefined;
      if (key && !(key in fieldErrors)) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }
  const { name, description, phone, logo } = parsed.data;

  const existing = await prisma.agency.findUnique({ where: { ownerId: user.id }, select: { logo: true } });

  // A new logo must be an upload in this user's own Cloudinary folder; keeping the current one is fine.
  if (logo && logo.url !== existing?.logo && !isOwnedCloudinaryImage(logo.url, logo.publicId, [user.id])) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: { logo: "This logo wasn't uploaded through this site. Please upload it again." },
    };
  }

  if (logo && logo.url !== existing?.logo && logo.publicId) {
    const check = await verifyUploadedImages([logo.publicId]);
    if (!check.ok) {
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: { logo: check.reason } };
    }
  }

  const data = {
    name,
    description: description || null,
    phone: normalizeAgencyPhone(phone) || null,
    logo: logo?.url ?? null,
  };

  await prisma.agency.upsert({
    where: { ownerId: user.id },
    create: { ...data, ownerId: user.id },
    update: data,
  });

  revalidatePath("/dashboard/agency");
  revalidatePath(`/agents/${user.id}`);
  return { ok: true, message: existing ? "Agency profile updated." : "Agency profile created." };
}
