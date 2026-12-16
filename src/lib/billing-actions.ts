"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { getCurrentUser, LISTING_ROLES } from "@/lib/auth-guard";
import {
  addDays,
  failPayment,
  formatBillingDate,
  fulfillPayment,
  getActiveSubscription,
  isFeaturedNow,
  lockUserBilling,
  pendingPaymentCutoff,
} from "@/lib/billing";
import { BOOST_DAYS } from "@/lib/constants";
import { getPaymentProvider, PaymentConfigError, type ChargeResult } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { boostSchema, purchaseSchema, type PurchaseInput } from "@/lib/validations/billing";

/**
 * Agent billing server actions. Each one re-reads the user (role, blocked state)
 * from the database and re-checks ownership; nothing is trusted from the client
 * except the ids it asks about.
 */

export type BillingActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; upgradeUrl?: string };

export type PurchaseResult =
  | { ok: true; status: "COMPLETED"; message: string }
  | { ok: true; status: "PENDING"; redirectUrl: string }
  | { ok: false; error: string };

function revalidateBilling() {
  // Plans and featured flags show up on the pricing page, the dashboard,
  // the homepage and the listings, so refresh everything.
  revalidatePath("/", "layout");
}

// ─────────────────────────────────────────────────────────────
// Purchase a package
// ─────────────────────────────────────────────────────────────

export async function purchasePackage(input: PurchaseInput): Promise<PurchaseResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again to buy a plan." };
  if (user.role !== "AGENT") return { ok: false, error: "Only agent accounts can buy plans." };

  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request. Please reload the page and try again." };
  const { packageId, idempotencyKey, testOutcome } = parsed.data;

  let provider;
  try {
    provider = getPaymentProvider();
  } catch (error) {
    console.error("[billing] payment provider", error);
    return {
      ok: false,
      error:
        error instanceof PaymentConfigError
          ? "Online payments are not available right now. Please try again later."
          : "Something went wrong. Please try again.",
    };
  }

  const pkg = await prisma.package.findFirst({
    where: { id: packageId, isActive: true },
    select: { id: true, name: true, price: true, durationDays: true },
  });
  if (!pkg) return { ok: false, error: "This package is no longer available. Please pick another one." };

  // 1. Reserve: one PENDING payment per attempt, at most one in flight per user.
  let reservation:
    | { kind: "created"; paymentId: string }
    | { kind: "duplicate"; status: string; failureReason: string | null }
    | { kind: "busy" };
  try {
    reservation = await prisma.$transaction(async (tx) => {
      await lockUserBilling(tx, user.id);

      const existing = await tx.payment.findUnique({
        where: { userId_idempotencyKey: { userId: user.id, idempotencyKey } },
        select: { status: true, failureReason: true },
      });
      if (existing) return { kind: "duplicate", status: existing.status, failureReason: existing.failureReason } as const;

      const inFlight = await tx.payment.findFirst({
        where: { userId: user.id, status: "PENDING", createdAt: { gte: pendingPaymentCutoff() } },
        select: { id: true },
      });
      if (inFlight) return { kind: "busy" } as const;

      const payment = await tx.payment.create({
        data: {
          userId: user.id,
          packageId: pkg.id,
          amount: pkg.price,
          method: provider.method,
          provider: provider.id,
          isTest: provider.isTestMode,
          status: "PENDING",
          idempotencyKey,
        },
        select: { id: true },
      });
      return { kind: "created", paymentId: payment.id } as const;
    });
  } catch (error) {
    // Two requests with the same key racing past the lookup: the unique index wins.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "This payment is already being processed." };
    }
    console.error("[billing] reserve payment", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }

  if (reservation.kind === "busy") {
    return { ok: false, error: "Another payment is still in progress. Please wait a moment and check your billing page." };
  }
  if (reservation.kind === "duplicate") {
    if (reservation.status === "COMPLETED") {
      return { ok: true, status: "COMPLETED", message: "This purchase was already completed." };
    }
    if (reservation.status === "PENDING") return { ok: false, error: "This payment is already being processed." };
    return { ok: false, error: reservation.failureReason ?? "This payment attempt failed. Please try again." };
  }

  const paymentId = reservation.paymentId;

  // 2. Charge (outside any transaction: gateways can be slow).
  let result: ChargeResult;
  try {
    result = await provider.charge({
      paymentId,
      amount: pkg.price,
      description: `${pkg.name} plan (${pkg.durationDays} days)`,
      customer: { id: user.id, name: user.name, email: user.email },
      ...(provider.isTestMode && testOutcome ? { testOutcome } : {}),
    });
  } catch (error) {
    console.error("[billing] charge", error);
    result = { status: "FAILED", reason: "The payment provider could not be reached. You were not charged." };
  }

  // 3. Settle.
  if (result.status === "FAILED") {
    await failPayment(paymentId, result.reason, result.reference);
    revalidateBilling();
    return { ok: false, error: result.reason };
  }

  if (result.status === "PENDING") {
    if (result.reference) {
      await prisma.payment.update({ where: { id: paymentId }, data: { reference: result.reference } });
    }
    return { ok: true, status: "PENDING", redirectUrl: result.redirectUrl };
  }

  try {
    const fulfilled = await fulfillPayment(paymentId, result.reference);
    revalidateBilling();
    return {
      ok: true,
      status: "COMPLETED",
      message: `${fulfilled.packageName} plan activated until ${formatBillingDate(fulfilled.endDate)}.`,
    };
  } catch (error) {
    // Money was taken but the plan couldn't be activated: record it for manual review.
    console.error(`[billing] payment ${paymentId} charged but fulfilment failed`, error);
    await prisma.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: {
        status: "COMPLETED",
        reference: result.reference,
        failureReason: "Charged, but the plan could not be activated. Needs manual review.",
      },
    });
    revalidateBilling();
    return {
      ok: false,
      error: `Your payment went through, but we couldn't activate the plan. Please contact support with reference ${result.reference}.`,
    };
  }
}

// ─────────────────────────────────────────────────────────────
// Boost / feature a listing
// ─────────────────────────────────────────────────────────────

export async function boostProperty(propertyId: string): Promise<BillingActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again." };
  if (!LISTING_ROLES.includes(user.role)) return { ok: false, error: "Only agents can feature listings." };

  const parsed = boostSchema.safeParse({ propertyId });
  if (!parsed.success) return { ok: false, error: "Invalid listing." };

  try {
    const result = await prisma.$transaction(async (tx): Promise<BillingActionResult> => {
      // Same lock as purchases: concurrent boosts can't spend one slot twice.
      await lockUserBilling(tx, user.id);

      const property = await tx.property.findUnique({
        where: { id: parsed.data.propertyId },
        select: { id: true, ownerId: true, title: true, status: true, isFeatured: true, featuredUntil: true },
      });
      // Ownership is checked against the database, even for admins.
      if (!property || property.ownerId !== user.id) {
        return { ok: false, error: "You can only feature your own listings." };
      }
      if (property.status !== "APPROVED") {
        return { ok: false, error: "Only live (approved) listings can be featured." };
      }
      const now = new Date();
      if (isFeaturedNow(property.isFeatured, property.featuredUntil, now)) {
        return {
          ok: false,
          error: property.featuredUntil
            ? `This listing is already featured until ${formatBillingDate(property.featuredUntil)}.`
            : "This listing is already featured.",
        };
      }

      const plan = await getActiveSubscription(user.id, tx);
      if (!plan || plan.featuredSlots === 0) {
        return {
          ok: false,
          error: "Your current plan has no featured slots. Buy a package with featured slots to boost listings.",
          upgradeUrl: "/pricing",
        };
      }
      if (plan.featuredLeft <= 0) {
        return {
          ok: false,
          error: `You've used all ${plan.featuredSlots} featured slots of your ${plan.packageName} plan. Renew or upgrade to get more.`,
          upgradeUrl: "/pricing",
        };
      }

      const featuredUntil = addDays(now, BOOST_DAYS);
      await tx.featuredBoost.create({
        data: {
          subscriptionId: plan.subscriptionId,
          propertyId: property.id,
          days: BOOST_DAYS,
          startsAt: now,
          endsAt: featuredUntil,
        },
      });
      await tx.property.update({
        where: { id: property.id },
        data: { isFeatured: true, featuredUntil },
      });

      const left = plan.featuredLeft - 1;
      return {
        ok: true,
        message: `"${property.title}" is featured until ${formatBillingDate(featuredUntil)}. ${left} featured ${left === 1 ? "slot" : "slots"} left.`,
      };
    });

    if (result.ok) revalidateBilling();
    return result;
  } catch (error) {
    console.error("[billing] boost", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
