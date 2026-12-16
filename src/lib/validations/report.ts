import type { ReportReason } from "@prisma/client";
import { z } from "zod";

import { textField } from "@/lib/sanitize";

export const REPORT_REASON_VALUES = [
  "FAKE_LISTING",
  "WRONG_PRICE",
  "WRONG_DETAILS",
  "ALREADY_SOLD",
  "DUPLICATE",
  "OFFENSIVE",
  "OTHER",
] as const satisfies readonly ReportReason[];

/** Shared by the report dialog (client) and POST /api/properties/[id]/reports. */
export const reportSchema = z
  .object({
    reason: z.enum(REPORT_REASON_VALUES, "Choose a reason"),
    details: textField().max(500, "Details must be at most 500 characters"),
  })
  .refine((data) => data.reason !== "OTHER" || data.details.length >= 10, {
    path: ["details"],
    message: "Please describe the problem (at least 10 characters)",
  });

export type ReportInput = z.infer<typeof reportSchema>;
