"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getCurrentUser, LISTING_ROLES } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { inquiryStatusSchema, leadNotesSchema } from "@/lib/validations/lead";

/**
 * CRM actions on inquiries ("leads"). Each one re-reads the user (role and
 * blocked flag) from the database and only touches inquiries on listings the
 * user owns — the ownership check is part of the `where`, so another agent's
 * inquiry id simply matches nothing.
 */

export type LeadActionResult = { ok: true; message: string } | { ok: false; error: string };

const idSchema = z.string().min(1).max(64);

async function currentAgent() {
  const user = await getCurrentUser();
  return user && LISTING_ROLES.includes(user.role) ? user : null;
}

export async function updateLeadStatus(inquiryId: string, status: string): Promise<LeadActionResult> {
  const user = await currentAgent();
  if (!user) return { ok: false, error: "Please log in as an agent to manage leads." };

  const id = idSchema.safeParse(inquiryId);
  const parsed = inquiryStatusSchema.safeParse(status);
  if (!id.success || !parsed.success) return { ok: false, error: "Invalid request." };

  const { count } = await prisma.inquiry.updateMany({
    where: { id: id.data, property: { ownerId: user.id } },
    data: { status: parsed.data },
  });
  if (count === 0) return { ok: false, error: "This lead doesn't exist or isn't yours." };

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Lead marked as ${parsed.data.toLowerCase()}.` };
}

export async function updateLeadNotes(inquiryId: string, notes: string): Promise<LeadActionResult> {
  const user = await currentAgent();
  if (!user) return { ok: false, error: "Please log in as an agent to manage leads." };

  const id = idSchema.safeParse(inquiryId);
  const parsed = leadNotesSchema.safeParse(notes);
  if (!id.success) return { ok: false, error: "Invalid request." };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid notes." };

  const { count } = await prisma.inquiry.updateMany({
    where: { id: id.data, property: { ownerId: user.id } },
    data: { notes: parsed.data || null },
  });
  if (count === 0) return { ok: false, error: "This lead doesn't exist or isn't yours." };

  revalidatePath("/dashboard/leads");
  return { ok: true, message: parsed.data ? "Notes saved." : "Notes cleared." };
}
