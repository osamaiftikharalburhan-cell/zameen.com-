import { z } from "zod";

export const purchaseSchema = z.object({
  packageId: z.string().min(1).max(64),
  /** Generated once per checkout attempt; repeats of the same key are one purchase. */
  idempotencyKey: z.uuid(),
  /** Only used by test-mode providers to simulate the result. */
  testOutcome: z.enum(["success", "failure"]).optional(),
});

export type PurchaseInput = z.infer<typeof purchaseSchema>;

export const boostSchema = z.object({
  propertyId: z.string().min(1).max(64),
});
