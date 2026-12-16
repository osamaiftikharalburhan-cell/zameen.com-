import { z } from "zod";

import { lineField, textField } from "@/lib/sanitize";

/** Mobile (03xx…) or landline (042…, 021…) in local or +92 form, spaces/dashes allowed. */
const PK_PHONE = /^(?:\+92|0092|0)\d{9,10}$/;

function compactPhone(value: string): string {
  return value.replace(/[\s().-]/g, "");
}

/** "042-3512 3456" → "+924235123456"; "" stays "". */
export function normalizeAgencyPhone(value: string): string {
  const compact = compactPhone(value.trim());
  if (!compact) return "";
  if (compact.startsWith("+92")) return compact;
  if (compact.startsWith("0092")) return `+92${compact.slice(4)}`;
  return `+92${compact.slice(1)}`;
}

/** Shared by the agency profile form (client) and the save action (server). */
export const agencySchema = z.object({
  name: lineField()
    .min(2, "Agency name must be at least 2 characters")
    .max(100, "Agency name must be at most 100 characters"),
  description: textField().max(2000, "Description must be at most 2000 characters"),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || PK_PHONE.test(compactPhone(value)), {
      message: "Enter a valid Pakistani number, e.g. 042-35123456 or 03001234567",
    }),
  logo: z
    .object({
      url: z.url("Invalid logo URL").max(500),
      publicId: z
        .string()
        .max(255)
        .regex(/^[A-Za-z0-9_\-/]+$/, "Invalid image id")
        .nullable(),
    })
    .nullable(),
});

export type AgencyInput = z.infer<typeof agencySchema>;
