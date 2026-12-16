import { z } from "zod";

import { textField } from "@/lib/sanitize";

export const INQUIRY_STATUSES = ["NEW", "CONTACTED", "CLOSED"] as const;

export const inquiryStatusSchema = z.enum(INQUIRY_STATUSES, "Choose a valid status");

export const leadNotesSchema = textField()
  .max(2000, "Notes must be at most 2000 characters");

export const INQUIRY_STATUS_LABELS: Record<(typeof INQUIRY_STATUSES)[number], string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  CLOSED: "Closed",
};
