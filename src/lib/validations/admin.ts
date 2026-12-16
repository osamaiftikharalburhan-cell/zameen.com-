import { z } from "zod";

import { lineField, textField } from "@/lib/sanitize";

/** Shared by the admin forms (client) and the admin server actions (server). */

export const idSchema = z.string().min(1).max(64);

export const rejectReasonSchema = textField()
  .min(10, "Please give a reason of at least 10 characters")
  .max(500, "Reason must be at most 500 characters");

export const roleSchema = z.enum(["BUYER", "AGENT", "ADMIN"], "Choose a valid role");

export const packageSchema = z.object({
  name: lineField()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters"),
  price: z
    .number("Enter a price")
    .int("Price must be a whole number of rupees")
    .min(0, "Price can't be negative")
    .max(10_000_000, "Price is too high"),
  durationDays: z
    .number("Enter a duration")
    .int("Duration must be a whole number of days")
    .min(1, "At least 1 day")
    .max(730, "At most 730 days"),
  maxListings: z
    .number("Enter the listing limit")
    .int("Must be a whole number")
    .min(1, "At least 1 listing")
    .max(10_000, "Too many listings"),
  featuredSlots: z
    .number("Enter the featured slots")
    .int("Must be a whole number")
    .min(0, "Can't be negative")
    .max(1_000, "Too many featured slots"),
  isActive: z.boolean(),
});

export type PackageInput = z.infer<typeof packageSchema>;
