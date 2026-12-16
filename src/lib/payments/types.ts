import type { PaymentMethod } from "@prisma/client";

/**
 * Payment provider abstraction. The billing code (src/lib/billing.ts) only talks
 * to this interface, so a real gateway (JazzCash, Easypaisa) can be added as
 * another implementation without touching the purchase flow.
 */

export type PaymentProviderId = "mock" | "jazzcash" | "easypaisa";

/** Outcome a test-mode provider should simulate. Real providers ignore it. */
export type TestOutcome = "success" | "failure";

export type ChargeRequest = {
  /** Our Payment.id, used as the merchant order / bill reference. */
  paymentId: string;
  /** Amount in PKR (whole rupees). */
  amount: number;
  description: string;
  customer: { id: string; name: string; email: string };
  /** Only honoured by test-mode providers. */
  testOutcome?: TestOutcome;
};

export type ChargeResult =
  /** Money received. `reference` is the gateway's transaction id. */
  | { status: "COMPLETED"; reference: string }
  /** Declined, cancelled or errored. `reason` is safe to show to the user. */
  | { status: "FAILED"; reference?: string; reason: string }
  /**
   * Hosted-checkout gateways (JazzCash / Easypaisa redirect flows): send the user
   * to `redirectUrl`. The gateway's callback then finishes the payment with
   * `fulfillPayment()` / `failPayment()` from src/lib/billing.ts.
   */
  | { status: "PENDING"; reference?: string; redirectUrl: string };

export interface PaymentProvider {
  readonly id: PaymentProviderId;
  /** Shown in the checkout dialog. */
  readonly displayName: string;
  /** Stored on Payment.method. */
  readonly method: PaymentMethod;
  /** True when no real money moves. The UI must show a "Test mode" label. */
  readonly isTestMode: boolean;
  charge(request: ChargeRequest): Promise<ChargeResult>;
}

/** The serializable part of a provider, safe to pass to client components. */
export type PaymentProviderInfo = {
  id: PaymentProviderId;
  displayName: string;
  isTestMode: boolean;
};
