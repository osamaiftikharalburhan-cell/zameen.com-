import "server-only";

import { MockPaymentProvider } from "@/lib/payments/mock";
import type { PaymentProvider, PaymentProviderInfo } from "@/lib/payments/types";

export type { ChargeRequest, ChargeResult, PaymentProvider, PaymentProviderInfo, TestOutcome } from "@/lib/payments/types";

/** Thrown when payments are misconfigured. The message is for logs and admins. */
export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }
}

const mockProvider = new MockPaymentProvider();

/**
 * The provider selected by PAYMENT_PROVIDER (default "mock").
 *
 * To add JazzCash / Easypaisa: implement `PaymentProvider` in this folder (e.g.
 * jazzcash.ts), add a `case` below, and add a callback route that calls
 * `fulfillPayment()` / `failPayment()` from src/lib/billing.ts.
 */
export function getPaymentProvider(): PaymentProvider {
  const id = (process.env.PAYMENT_PROVIDER ?? "").trim().toLowerCase() || "mock";

  switch (id) {
    case "mock":
      // A production site must never hand out plans for simulated payments by accident.
      if (process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_PAYMENTS !== "true") {
        throw new PaymentConfigError(
          'The mock payment provider is disabled in production. Set ALLOW_MOCK_PAYMENTS="true" to use it anyway (test deployments only).',
        );
      }
      return mockProvider;
    default:
      throw new PaymentConfigError(`Unknown PAYMENT_PROVIDER "${id}". Supported: mock.`);
  }
}

/** Provider details for the UI, or null when payments are unavailable. */
export function getPaymentProviderInfo(): PaymentProviderInfo | null {
  try {
    const provider = getPaymentProvider();
    return { id: provider.id, displayName: provider.displayName, isTestMode: provider.isTestMode };
  } catch (error) {
    console.error("[payments]", error instanceof Error ? error.message : error);
    return null;
  }
}
