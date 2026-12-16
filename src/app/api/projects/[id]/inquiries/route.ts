import { NextResponse } from "next/server";

import { jsonError, readJson, tooManyRequests, validationError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimitAll, rateLimitHeaders, retryAfterText } from "@/lib/rate-limit";
import { normalizePakistaniPhone } from "@/lib/validations/auth";
import { projectInquirySchema } from "@/lib/validations/project";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/projects/[id]/inquiries — a logged-in user contacts a project's developer.
 * Developers have no account on the site, so every admin gets a Notification with the
 * buyer's contact details and full message, and passes it on.
 */
export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in to contact the developer.");

  // Shares its limits with property inquiries.
  const limit = await rateLimitAll([
    ["inquiryUser", user.id],
    ["inquiryIp", getClientIp(request.headers)],
  ]);
  if (!limit.success) {
    return tooManyRequests(
      `You've sent a lot of inquiries recently. ${retryAfterText(limit.retryAfter)}`,
      rateLimitHeaders(limit),
    );
  }

  const parsed = projectInquirySchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);

  const [project, admins] = await Promise.all([
    prisma.project.findUnique({ where: { id }, select: { name: true, slug: true, developerName: true } }),
    prisma.user.findMany({ where: { role: "ADMIN", isBlocked: false }, select: { id: true } }),
  ]);
  if (!project) return jsonError(404, "This project is no longer available.");
  if (admins.length === 0) {
    // Nobody would see the message, so don't pretend it was sent.
    console.error("[project-inquiry] no active admin to notify");
    return jsonError(503, "We can't take inquiries right now. Please try again later.");
  }

  const phone = normalizePakistaniPhone(parsed.data.phone);
  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      title: `New project inquiry: ${project.name}`,
      body: `${user.name} (${phone}, ${user.email}) wants to contact ${project.developerName}.\nMessage: ${parsed.data.message}`,
      link: `/projects/${project.slug}`,
    })),
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
