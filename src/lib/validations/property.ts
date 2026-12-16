import { z } from "zod";

import { lineField, textField } from "@/lib/sanitize";

import { CITIES, MAX_PROPERTY_IMAGES, RESIDENTIAL_TYPES } from "@/lib/constants";

/**
 * Shared by the multi-step form (client) and the API routes (server).
 * Number inputs are converted in the form (empty → undefined / null), so the
 * schema works with real numbers and needs no coercion.
 */

// Rough bounding box of Pakistan, used to sanity-check map pins.
export const PK_BOUNDS = { minLat: 23.5, maxLat: 37.2, minLng: 60.8, maxLng: 77.9 };

export const propertyImageSchema = z.object({
  url: z.url("Invalid image URL").max(500),
  publicId: z
    .string()
    .max(255)
    .regex(/^[A-Za-z0-9_\-/]+$/, "Invalid image id")
    .nullable(),
});

export type PropertyImageInput = z.infer<typeof propertyImageSchema>;

const baseSchema = z.object({
  // ── Basic info ──
  purpose: z.enum(["SALE", "RENT"], "Choose whether the property is for sale or rent"),
  type: z.enum(["HOUSE", "FLAT", "PLOT", "COMMERCIAL", "FARMHOUSE"], "Choose a property type"),
  title: lineField()
    .min(10, "Title must be at least 10 characters")
    .max(120, "Title must be at most 120 characters"),
  description: textField()
    .min(30, "Description must be at least 30 characters")
    .max(5000, "Description must be at most 5000 characters"),
  price: z
    .number("Enter a price")
    .int("Price must be a whole number of rupees")
    .min(1000, "Price must be at least PKR 1,000")
    .max(100_000_000_000, "Price is too high"),

  // ── Location ──
  city: z.enum(CITIES, "Choose a city"),
  locality: lineField()
    .min(2, "Choose or type a locality")
    .max(100, "Locality must be at most 100 characters"),
  address: lineField().max(200, "Address must be at most 200 characters").nullable(),
  latitude: z
    .number()
    .min(PK_BOUNDS.minLat, "The pin must be inside Pakistan")
    .max(PK_BOUNDS.maxLat, "The pin must be inside Pakistan")
    .nullable(),
  longitude: z
    .number()
    .min(PK_BOUNDS.minLng, "The pin must be inside Pakistan")
    .max(PK_BOUNDS.maxLng, "The pin must be inside Pakistan")
    .nullable(),

  // ── Details ──
  area: z
    .number("Enter the area")
    .positive("Area must be greater than 0")
    .max(1_000_000, "Area is too large"),
  areaUnit: z.enum(["MARLA", "KANAL", "SQFT", "SQYD"], "Choose an area unit"),
  bedrooms: z
    .number()
    .int("Bedrooms must be a whole number")
    .min(0, "Bedrooms can't be negative")
    .max(50, "Bedrooms must be 50 or fewer")
    .nullable(),
  bathrooms: z
    .number()
    .int("Bathrooms must be a whole number")
    .min(0, "Bathrooms can't be negative")
    .max(50, "Bathrooms must be 50 or fewer")
    .nullable(),
  features: z
    .array(lineField().min(1).max(40))
    .max(25, "Choose at most 25 features"),

  // ── Images ──
  images: z
    .array(propertyImageSchema)
    .min(1, "Upload at least one photo")
    .max(MAX_PROPERTY_IMAGES, `You can upload at most ${MAX_PROPERTY_IMAGES} photos`),
});

// Cross-field rules only run once the fields they depend on are valid, so
// step-by-step validation in the form shows them at the right time.
const roomsGate = baseSchema.pick({ type: true, bedrooms: true, bathrooms: true });
const pinGate = baseSchema.pick({ latitude: true, longitude: true });

export const propertySchema = baseSchema
  .refine((d) => !RESIDENTIAL_TYPES.includes(d.type) || d.bedrooms !== null, {
    path: ["bedrooms"],
    message: "Enter the number of bedrooms",
    when: (payload) => roomsGate.safeParse(payload.value).success,
  })
  .refine((d) => !RESIDENTIAL_TYPES.includes(d.type) || d.bathrooms !== null, {
    path: ["bathrooms"],
    message: "Enter the number of bathrooms",
    when: (payload) => roomsGate.safeParse(payload.value).success,
  })
  .refine((d) => (d.latitude === null) === (d.longitude === null), {
    path: ["latitude"],
    message: "Place the pin again — the location is incomplete",
    when: (payload) => pinGate.safeParse(payload.value).success,
  });

export type PropertyInput = z.infer<typeof propertySchema>;
export type PropertyField = keyof PropertyInput;

/** Which form fields live on which step (used for per-step validation). */
export const PROPERTY_STEP_FIELDS = {
  basic: ["purpose", "type", "title", "description", "price"],
  location: ["city", "locality", "address", "latitude", "longitude"],
  details: ["area", "areaUnit", "bedrooms", "bathrooms", "features"],
  images: ["images"],
} as const satisfies Record<string, readonly PropertyField[]>;
