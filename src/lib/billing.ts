import "server-only";

import type { PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";

import {
  FREE_LISTING_LIMIT,
  LIMITED_LISTING_STATUSES,
  PENDING_PAYMENT_TIMEOUT_MINUTES,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";

/**
 * Subscriptions, listing limits, featured slots and payment bookkeeping.
 * Everything that changes billing state for a user runs inside a transaction
 * holding that user's billing lock (see `lockUserBilling`), so two requests
 * (a double click, two tabs) can't both spend the same slot or buy twice.
 */

/** `prisma` itself or an interactive-transaction client. */
type Db = Prisma.TransactionClient;

const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** A listing counts as featured only while its featured period hasn't ended. */
export function isFeaturedNow(isFeatured: boolean, featuredUntil: Date | null, now = new Date()): boolean {
  return isFeatured && (featuredUntil === null || featuredUntil > now);
}

// ─────────────────────────────────────────────────────────────
// Locks
// ─────────────────────────────────────────────────────────────

/**
 * Postgres advisory lock held until the surrounding transaction ends.
 * Serialises purchases, payment fulfilment and boosts for one user.
 */
export async function lockUserBilling(tx: Db, userId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`billing:${userId}`}))`;
}

/** Serialises "count listings, then create one" so the limit can't be raced. */
export async function lockUserListings(tx: Db, userId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`listings:${userId}`}))`;
}

// ─────────────────────────────────────────────────────────────
// Active plan
// ─────────────────────────────────────────────────────────────

export type ActivePlan = {
  subscriptionId: string;
  packageId: string;
  packageName: string;
  startDate: Date;
  endDate: Date;
  maxListings: number;
  featuredSlots: number;
  featuredUsed: number;
  featuredLeft: number;
};

/**
 * The user's current plan: ACTIVE and inside its date range. A subscription whose
 * end date has passed doesn't count even before the cron marks it EXPIRED.
 */
export async function getActiveSubscription(userId: string, db: Db = prisma): Promise<ActivePlan | null> {
  const now = new Date();
  const sub = await db.subscription.findFirst({
    where: { userId, status: "ACTIVE", startDate: { lte: now }, endDate: { gt: now } },
    orderBy: { endDate: "desc" },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      package: { select: { id: true, name: true, maxListings: true, featuredSlots: true } },
      _count: { select: { boosts: true } },
    },
  });
  if (!sub) return null;

  const featuredUsed = sub._count.boosts;
  return {
    subscriptionId: sub.id,
    packageId: sub.package.id,
    packageName: sub.package.name,
    startDate: sub.startDate,
    endDate: sub.endDate,
    maxListings: sub.package.maxListings,
    featuredSlots: sub.package.featuredSlots,
    featuredUsed,
    featuredLeft: Math.max(0, sub.package.featuredSlots - featuredUsed),
  };
}

// ─────────────────────────────────────────────────────────────
// Listing limit
// ─────────────────────────────────────────────────────────────

export type ListingQuota = {
  used: number;
  limit: number;
  /** Package name, or null on the free tier. */
  planName: string | null;
  canCreate: boolean;
};

export async function getListingQuota(userId: string, db: Db = prisma): Promise<ListingQuota> {
  const [plan, used] = await Promise.all([
    getActiveSubscription(userId, db),
    db.property.count({ where: { ownerId: userId, status: { in: [...LIMITED_LISTING_STATUSES] } } }),
  ]);
  const limit = plan?.maxListings ?? FREE_LISTING_LIMIT;
  return { used, limit, planName: plan?.packageName ?? null, canCreate: used < limit };
}

export function listingLimitMessage(quota: ListingQuota): string {
  const scope = quota.planName ? `your ${quota.planName} plan` : "the free plan";
  return `You've reached the limit of ${quota.limit} ${quota.limit === 1 ? "listing" : "listings"} on ${scope} (${quota.used} in use). Upgrade your plan to post more, or delete listings you no longer need.`;
}

/** Thrown inside a transaction to abort it when the listing limit is reached. */
export class ListingLimitError extends Error {
  constructor(readonly quota: ListingQuota) {
    super(listingLimitMessage(quota));
    this.name = "ListingLimitError";
  }
}

// ─────────────────────────────────────────────────────────────
// Payments
// ─────────────────────────────────────────────────────────────

export function pendingPaymentCutoff(now = new Date()): Date {
  return new Date(now.getTime() - PENDING_PAYMENT_TIMEOUT_MINUTES * 60 * 1000);
}

export type FulfillResult = { subscriptionId: string; packageName: string; endDate: Date; alreadyDone: boolean };

/**
 * Marks a PENDING payment as COMPLETED and activates its package. Safe to call
 * twice (e.g. a gateway retrying its callback): the second call changes nothing.
 *
 * Rules: the new plan starts now and the current plan (if any) is cancelled.
 * Renewing the same package carries the unused days over, so nothing is lost.
 */
export async function fulfillPayment(paymentId: string, reference: string): Promise<FulfillResult> {
  return prisma.$transaction(async (tx) => {
    const owner = await tx.payment.findUnique({ where: { id: paymentId }, select: { userId: true } });
    if (!owner) throw new Error(`Payment ${paymentId} not found`);
    await lockUserBilling(tx, owner.userId);

    // Re-read under the lock.
    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: {
        id: true,
        userId: true,
        status: true,
        subscription: { select: { id: true, endDate: true, package: { select: { name: true } } } },
        package: { select: { id: true, name: true, durationDays: true } },
      },
    });

    if (payment.status === "COMPLETED" && payment.subscription) {
      return {
        subscriptionId: payment.subscription.id,
        packageName: payment.subscription.package.name,
        endDate: payment.subscription.endDate,
        alreadyDone: true,
      };
    }
    if (payment.status !== "PENDING") throw new Error(`Payment ${paymentId} is ${payment.status}, not PENDING`);
    if (!payment.package) throw new Error(`Payment ${paymentId} has no package`);

    const pkg = payment.package;
    const now = new Date();
    let endDate = addDays(now, pkg.durationDays);

    const current = await getActiveSubscription(payment.userId, tx);
    if (current) {
      if (current.packageId === pkg.id) {
        endDate = new Date(endDate.getTime() + Math.max(0, current.endDate.getTime() - now.getTime()));
      }
      await tx.subscription.update({ where: { id: current.subscriptionId }, data: { status: "CANCELLED" } });
    }

    const subscription = await tx.subscription.create({
      data: { userId: payment.userId, packageId: pkg.id, startDate: now, endDate, status: "ACTIVE" },
      select: { id: true },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "COMPLETED", reference, failureReason: null, subscriptionId: subscription.id },
    });

    await tx.notification.create({
      data: {
        userId: payment.userId,
        title: "Plan activated",
        body: `Your ${pkg.name} plan is active until ${formatBillingDate(endDate)}.`,
        link: "/dashboard/billing",
      },
    });

    return { subscriptionId: subscription.id, packageName: pkg.name, endDate, alreadyDone: false };
  });
}

/** Marks a PENDING payment as FAILED. Does nothing if it was already settled. */
export async function failPayment(paymentId: string, reason: string, reference?: string): Promise<void> {
  await prisma.payment.updateMany({
    where: { id: paymentId, status: "PENDING" },
    data: { status: "FAILED", failureReason: reason.slice(0, 500), ...(reference ? { reference } : {}) },
  });
}

const billingDateFormat = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

export function formatBillingDate(date: Date): string {
  return billingDateFormat.format(date);
}

// ─────────────────────────────────────────────────────────────
// Billing page
// ─────────────────────────────────────────────────────────────

export type PaymentHistoryRow = {
  id: string;
  createdAt: Date;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  isTest: boolean;
  reference: string | null;
  failureReason: string | null;
  packageName: string | null;
};

export type BillingSummary = {
  plan: ActivePlan | null;
  quota: ListingQuota;
  featuredNow: number;
  payments: PaymentHistoryRow[];
};

export async function getBillingSummary(userId: string): Promise<BillingSummary> {
  const now = new Date();
  const [plan, quota, featuredNow, payments] = await Promise.all([
    getActiveSubscription(userId),
    getListingQuota(userId),
    prisma.property.count({
      where: { ownerId: userId, isFeatured: true, OR: [{ featuredUntil: null }, { featuredUntil: { gt: now } }] },
    }),
    prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        createdAt: true,
        amount: true,
        method: true,
        status: true,
        isTest: true,
        reference: true,
        failureReason: true,
        package: { select: { name: true } },
      },
    }),
  ]);

  return {
    plan,
    quota,
    featuredNow,
    payments: payments.map(({ package: pkg, ...row }) => ({ ...row, packageName: pkg?.name ?? null })),
  };
}

// ─────────────────────────────────────────────────────────────
// Cron: expire plans, featured listings and abandoned payments
// ─────────────────────────────────────────────────────────────

export type ExpiryResult = {
  subscriptionsExpired: number;
  featuredExpired: number;
  paymentsTimedOut: number;
};

export async function runExpiry(now = new Date()): Promise<ExpiryResult> {
  const expiredSubs = await prisma.subscription.updateManyAndReturn({
    where: { status: "ACTIVE", endDate: { lte: now } },
    data: { status: "EXPIRED" },
    select: { userId: true, packageId: true },
  });

  if (expiredSubs.length > 0) {
    const packages = await prisma.package.findMany({
      where: { id: { in: [...new Set(expiredSubs.map((s) => s.packageId))] } },
      select: { id: true, name: true },
    });
    const names = new Map(packages.map((p) => [p.id, p.name]));
    await prisma.notification.createMany({
      data: expiredSubs.map((sub) => {
        const name = names.get(sub.packageId);
        return {
          userId: sub.userId,
          title: "Plan expired",
          body: `Your ${name ? `${name} ` : ""}plan has expired. Your listings stay online, but you're back on the free limit of ${FREE_LISTING_LIMIT} listings. Renew to keep posting and boosting.`,
          link: "/pricing",
        };
      }),
    });
  }

  const expiredFeatured = await prisma.property.updateManyAndReturn({
    where: { isFeatured: true, featuredUntil: { lte: now } },
    data: { isFeatured: false },
    select: { ownerId: true, title: true, id: true },
  });

  if (expiredFeatured.length > 0) {
    await prisma.notification.createMany({
      data: expiredFeatured.map((p) => ({
        userId: p.ownerId,
        title: "Featured period ended",
        body: `"${p.title}" is no longer featured. Boost it again from My properties.`,
        link: "/dashboard/properties",
      })),
    });
  }

  const timedOut = await prisma.payment.updateMany({
    where: { status: "PENDING", createdAt: { lt: pendingPaymentCutoff(now) } },
    data: {
      status: "FAILED",
      failureReason: `Timed out: no confirmation from the payment provider within ${PENDING_PAYMENT_TIMEOUT_MINUTES} minutes.`,
    },
  });

  return {
    subscriptionsExpired: expiredSubs.length,
    featuredExpired: expiredFeatured.length,
    paymentsTimedOut: timedOut.count,
  };
}
