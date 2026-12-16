import { z } from "zod";

import { lineField } from "@/lib/sanitize";

/**
 * Pakistani mobile numbers. Accepts the common ways people type them:
 *   03001234567 · 0300-1234567 · 0300 1234567 · +923001234567 · 923001234567
 * Use `normalizePakistaniPhone` to convert to the canonical +923XXXXXXXXX form.
 */
const PK_MOBILE_REGEX = /^(?:\+92|92|0)3\d{9}$/;

export function isPakistaniMobile(raw: string): boolean {
  return PK_MOBILE_REGEX.test(raw.replace(/[\s-]/g, ""));
}

export function normalizePakistaniPhone(raw: string): string {
  const compact = raw.replace(/[\s-]/g, "");
  const local = compact.replace(/^(?:\+92|92|0)/, "");
  return `+92${local}`;
}

/** Roles a user may pick for themselves. ADMIN can never be self-assigned. */
export const SELF_ASSIGNABLE_ROLES = ["BUYER", "AGENT"] as const;
export type SelfAssignableRole = (typeof SELF_ASSIGNABLE_ROLES)[number];

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: lineField()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be at most 80 characters"),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .pipe(z.email("Enter a valid email address")),
    phone: z
      .string()
      .trim()
      .min(1, "Phone number is required")
      .refine(isPakistaniMobile, "Enter a valid Pakistani mobile number, e.g. 03001234567"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters")
      .regex(/[a-z]/, "Password must contain a lowercase letter")
      .regex(/[A-Z]/, "Password must contain an uppercase letter")
      .regex(/\d/, "Password must contain a number")
      .regex(/[^A-Za-z0-9]/, "Password must contain a special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    role: z.enum(SELF_ASSIGNABLE_ROLES, "Please choose Buyer or Agent"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
