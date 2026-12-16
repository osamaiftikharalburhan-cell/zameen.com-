import {
  ClipboardCheckIcon,
  HouseIcon,
  ImagesIcon,
  ListChecksIcon,
  MapPinIcon,
  type LucideIcon,
} from "lucide-react";

import { PROPERTY_STEP_FIELDS, type PropertyField } from "@/lib/validations/property";

export type StepId = keyof typeof PROPERTY_STEP_FIELDS | "review";

export const FORM_STEPS: { id: StepId; title: string; description: string; icon: LucideIcon }[] = [
  { id: "basic", title: "Basic info", description: "Purpose, type, title and price", icon: HouseIcon },
  { id: "location", title: "Location", description: "City, locality and map pin", icon: MapPinIcon },
  { id: "details", title: "Details", description: "Area, rooms and features", icon: ListChecksIcon },
  { id: "images", title: "Images", description: "Up to 10 photos", icon: ImagesIcon },
  { id: "review", title: "Review", description: "Check and submit", icon: ClipboardCheckIcon },
];

/** Index of the step that contains `field` (or -1). */
export function stepIndexOfField(field: string): number {
  return FORM_STEPS.findIndex(
    (step) =>
      step.id !== "review" &&
      (PROPERTY_STEP_FIELDS[step.id] as readonly PropertyField[]).includes(field as PropertyField),
  );
}
