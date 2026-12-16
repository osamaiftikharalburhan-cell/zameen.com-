import "server-only";

import type { PaymentMethod } from "@prisma/client";

import type { ChargeRequest, ChargeResult, PaymentProvider } from "@/lib/payments/types";

const SIMULATED_LATENCY_MS = 800;

/**
 * Simulated gateway for development and demos. It never contacts a bank and never
 * moves money. The checkout dialog lets the tester pick the outcome.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly id = "mock" as const;
  readonly displayName = "Mock gateway (test mode)";
  readonly method: PaymentMethod = "MOCK";
  readonly isTestMode = true;

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    // Feels like a real round trip and makes double-click protection easy to see.
    await new Promise((resolve) => setTimeout(resolve, SIMULATED_LATENCY_MS));

    const reference = `MOCK-${request.paymentId}`;
    if (request.testOutcome === "failure") {
      return {
        status: "FAILED",
        reference,
        reason: "Simulated failure: the test payment was declined. No money was charged.",
      };
    }
    return { status: "COMPLETED", reference };
  }
}
