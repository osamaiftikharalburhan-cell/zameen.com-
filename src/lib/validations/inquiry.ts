import { z } from "zod";

import { textField } from "@/lib/sanitize";

import { isPakistaniMobile } from "@/lib/validations/auth";

/** How far ahead a buyer can ask for a visit. */
export const MAX_VISIT_DAYS_AHEAD = 90;

const PK_TIME_ZONE = "Asia/Karachi";

/** Today's date in Pakistan as "YYYY-MM-DD" (the format of <input type="date">). */
export function todayInPakistan(): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: PK_TIME_ZONE }).format(new Date());
}

/** "2026-11-20" + 3 → "2026-11-23" (pure calendar arithmetic, no time zones involved). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Stores a chosen visit day as midnight Pakistan time. */
export function visitDateToDate(value: string): Date {
  return new Date(`${value}T00:00:00+05:00`);
}

export function formatVisitDate(date: Date): string {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: PK_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Shared by the inquiry form (client) and POST /api/properties/[id]/inquiries. */
export const inquirySchema = z.object({
  message: textField()
    .min(10, "Message must be at least 10 characters")
    .max(1000, "Message must be at most 1000 characters"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .refine(isPakistaniMobile, "Enter a valid Pakistani mobile number, e.g. 03001234567"),
  /** "" = no preferred date. */
  visitDate: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value === "") return;
      if (!DATE_PATTERN.test(value) || Number.isNaN(Date.parse(value))) {
        ctx.addIssue({ code: "custom", message: "Enter a valid date" });
        return;
      }
      const today = todayInPakistan();
      if (value < today) {
        ctx.addIssue({ code: "custom", message: "The visit date can't be in the past" });
      } else if (value > addDays(today, MAX_VISIT_DAYS_AHEAD)) {
        ctx.addIssue({
          code: "custom",
          message: `Choose a date within the next ${MAX_VISIT_DAYS_AHEAD} days`,
        });
      }
    }),
});

export type InquiryInput = z.infer<typeof inquirySchema>;
