"use server";

import bcrypt from "bcryptjs";
import { AuthError, CredentialsSignin } from "next-auth";
import { headers } from "next/headers";

import { ACCOUNT_BLOCKED_CODE, RATE_LIMITED_CODE, signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit, retryAfterText } from "@/lib/rate-limit";
import {
  loginSchema,
  normalizePakistaniPhone,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "@/lib/validations/auth";

export type ActionResult<TField extends string = string> = {
  error?: string;
  fieldErrors?: Partial<Record<TField, string>>;
};

const BCRYPT_ROUNDS = 12;

/** Only allow same-origin relative paths, to prevent open redirects. */
function safeCallbackUrl(url: string | undefined, fallback: string): string {
  if (!url || !url.startsWith("/") || url.startsWith("//") || url.startsWith("/\\")) {
    return fallback;
  }
  return url;
}

function firstFieldErrors<TField extends string>(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<TField, string>> {
  const errors: Partial<Record<TField, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in errors)) {
      errors[key as TField] = issue.message;
    }
  }
  return errors;
}

export async function loginAction(
  values: LoginInput,
  callbackUrl?: string,
): Promise<ActionResult<keyof LoginInput>> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: firstFieldErrors(parsed.error.issues) };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeCallbackUrl(callbackUrl, "/"),
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      if (error instanceof CredentialsSignin && error.code === ACCOUNT_BLOCKED_CODE) {
        return { error: "Your account has been blocked. Please contact support if you think this is a mistake." };
      }
      if (error instanceof CredentialsSignin && error.code === RATE_LIMITED_CODE) {
        return { error: "Too many login attempts. Please wait 15 minutes and try again." };
      }
      if (error.type === "CredentialsSignin") {
        return { error: "Incorrect email or password." };
      }
      return { error: "Something went wrong while signing in. Please try again." };
    }
    // signIn() throws a NEXT_REDIRECT on success — let Next.js handle it.
    throw error;
  }
}

export async function registerAction(
  values: RegisterInput,
): Promise<ActionResult<keyof RegisterInput>> {
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: firstFieldErrors(parsed.error.issues) };
  }

  // Counted after validation, so typos in the form don't use up attempts.
  const limit = await rateLimit("register", getClientIp(await headers()));
  if (!limit.success) {
    return { error: `Too many sign-ups from your network. ${retryAfterText(limit.retryAfter)}` };
  }

  const { name, password, role } = parsed.data;
  const email = parsed.data.email.toLowerCase();
  const phone = normalizePakistaniPhone(parsed.data.phone);

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] },
    select: { email: true, phone: true },
  });

  if (existing) {
    const fieldErrors: ActionResult<keyof RegisterInput>["fieldErrors"] = {};
    if (existing.email === email) {
      fieldErrors.email = "An account with this email already exists.";
    }
    if (existing.phone === phone) {
      fieldErrors.phone = "An account with this phone number already exists.";
    }
    return { fieldErrors };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    await prisma.user.create({
      data: { name, email, phone, passwordHash, role },
    });
  } catch {
    return { error: "Could not create your account. Please try again." };
  }

  // Sign the new user in straight away.
  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: role === "AGENT" ? "/dashboard" : "/",
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created, but automatic sign-in failed. Please log in." };
    }
    throw error;
  }
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
