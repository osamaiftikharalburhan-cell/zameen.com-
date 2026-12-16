import { z } from "zod";

import { CITIES, MAX_PROJECT_IMAGES, PROJECT_STATUSES } from "@/lib/constants";
import { lineField, textField } from "@/lib/sanitize";
import { inquirySchema } from "@/lib/validations/inquiry";
import { PK_BOUNDS } from "@/lib/validations/property";

/** Shared by the admin project form (client) and the admin server actions (server). */

/** Hosts next/image may load project photos from (a subset of IMAGE_HOSTS in next.config.ts). */
const IMAGE_HOSTS = ["res.cloudinary.com", "images.unsplash.com"];

/** "Ravi Greens, Phase 2" → "ravi-greens-phase-2" */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 100)
    .replace(/^-+|-+$/g, "");
}

function isAllowedImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && IMAGE_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

const imageUrl = z
  .string()
  .max(500, "Photo link is too long")
  .refine(isAllowedImageUrl, "This photo can't be used. Please upload it again.");

export const projectSchema = z.object({
  name: lineField()
    .min(3, "Name must be at least 3 characters")
    .max(100, "Name must be at most 100 characters"),
  /** "" = generate it from the name. */
  slug: z
    .string()
    .trim()
    .max(100, "Link must be at most 100 characters")
    .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/, "Use lowercase letters, numbers and single dashes only"),
  city: z.enum(CITIES, "Choose a city"),
  developerName: lineField()
    .min(2, "Enter the developer's name")
    .max(100, "Developer name must be at most 100 characters"),
  description: textField()
    .min(30, "Description must be at least 30 characters")
    .max(5000, "Description must be at most 5,000 characters"),
  coverImage: z.string().min(1, "Add a cover photo").pipe(imageUrl),
  images: z.array(imageUrl).max(MAX_PROJECT_IMAGES, `At most ${MAX_PROJECT_IMAGES} gallery photos`),
  startingPrice: z
    .number("Enter a starting price")
    .int("Price must be a whole number of rupees")
    .min(1000, "Price must be at least PKR 1,000")
    .max(100_000_000_000, "Price is too high"),
  status: z.enum(PROJECT_STATUSES, "Choose a status"),
  /** "" = no payment plan shown. */
  paymentPlan: textField().max(2000, "Payment plan must be at most 2,000 characters"),
  amenities: z
    .array(lineField().min(1).max(60, "Each amenity must be at most 60 characters"))
    .max(40, "At most 40 amenities"),
  latitude: z
    .number("Click the map to set the location")
    .min(PK_BOUNDS.minLat, "The pin must be inside Pakistan")
    .max(PK_BOUNDS.maxLat, "The pin must be inside Pakistan"),
  longitude: z
    .number("Click the map to set the location")
    .min(PK_BOUNDS.minLng, "The pin must be inside Pakistan")
    .max(PK_BOUNDS.maxLng, "The pin must be inside Pakistan"),
  isFeatured: z.boolean(),
});

export type ProjectInput = z.infer<typeof projectSchema>;

/** "Contact developer" form: the property inquiry without the visit date. */
export const projectInquirySchema = inquirySchema.omit({ visitDate: true });

export type ProjectInquiryInput = z.infer<typeof projectInquirySchema>;
