"use client";

import { CheckCircle2Icon, Loader2Icon, XCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/auth/form-error";
import { TestModeBanner } from "@/components/billing/test-mode-banner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { purchasePackage } from "@/lib/billing-actions";
import type { PaymentProviderInfo, TestOutcome } from "@/lib/payments/types";
import { formatPKRFull } from "@/lib/utils";

export type CheckoutPackage = {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  maxListings: number;
  featuredSlots: number;
};

type CheckoutDialogProps = {
  pkg: CheckoutPackage;
  provider: PaymentProviderInfo;
  /** The agent's current plan, if any (decides renew vs switch wording). */
  current: { packageId: string; name: string; endsOn: string } | null;
  triggerLabel: string;
  triggerVariant?: "default" | "outline";
};

/** A fresh key per attempt. Works on plain-http LAN addresses where randomUUID is missing. */
function newIdempotencyKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function CheckoutDialog({ pkg, provider, current, triggerLabel, triggerVariant = "default" }: CheckoutDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<TestOutcome | null>(null);
  const keyRef = useRef<string>("");
  // Set synchronously, so a fast double click can't start a second request
  // before React re-renders the disabled button.
  const inFlight = useRef(false);

  const isRenewal = current?.packageId === pkg.id;
  const busy = pending || running !== null;

  function handleOpenChange(next: boolean) {
    if (busy) return;
    if (next) {
      keyRef.current = newIdempotencyKey();
      setError(undefined);
    }
    setOpen(next);
  }

  function pay(outcome: TestOutcome) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(undefined);
    setRunning(outcome);

    startTransition(async () => {
      try {
        const result = await purchasePackage({
          packageId: pkg.id,
          idempotencyKey: keyRef.current,
          ...(provider.isTestMode ? { testOutcome: outcome } : {}),
        });

        if (result.ok && result.status === "PENDING") {
          window.location.assign(result.redirectUrl);
          return;
        }
        if (result.ok) {
          toast.success(result.message);
          setOpen(false);
          router.push("/dashboard/billing");
          router.refresh();
          return;
        }
        setError(result.error);
        toast.error(result.error);
      } catch {
        setError("Network error. Please check your billing page before trying again.");
      } finally {
        // Each attempt is its own Payment record; a retry gets a new key.
        keyRef.current = newIdempotencyKey();
        inFlight.current = false;
        setRunning(null);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full" variant={triggerVariant}>
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isRenewal ? `Renew ${pkg.name}` : `Buy ${pkg.name}`}</DialogTitle>
          <DialogDescription>Review your order and confirm the payment.</DialogDescription>
        </DialogHeader>

        {provider.isTestMode && <TestModeBanner />}

        <dl className="divide-y rounded-lg border text-sm">
          <div className="flex justify-between gap-4 px-3 py-2">
            <dt className="text-muted-foreground">Package</dt>
            <dd className="font-medium">{pkg.name}</dd>
          </div>
          <div className="flex justify-between gap-4 px-3 py-2">
            <dt className="text-muted-foreground">Includes</dt>
            <dd className="text-right">
              {pkg.maxListings.toLocaleString("en-PK")} listings · {pkg.featuredSlots} featured{" "}
              {pkg.featuredSlots === 1 ? "slot" : "slots"} · {pkg.durationDays} days
            </dd>
          </div>
          <div className="flex justify-between gap-4 px-3 py-2">
            <dt className="text-muted-foreground">Paid with</dt>
            <dd>{provider.displayName}</dd>
          </div>
          <div className="flex justify-between gap-4 px-3 py-2 text-base">
            <dt className="font-medium">Total</dt>
            <dd className="font-bold">{pkg.price === 0 ? "Free" : formatPKRFull(pkg.price)}</dd>
          </div>
        </dl>

        {current && (
          <p className="text-sm text-muted-foreground">
            {isRenewal
              ? `The days left on your current ${current.name} plan (until ${current.endsOn}) are added to the new period. Featured slots start fresh.`
              : `Your current ${current.name} plan (until ${current.endsOn}) ends as soon as ${pkg.name} starts. Its unused days and featured slots are not carried over.`}
          </p>
        )}

        <FormError message={error} />

        <DialogFooter className="gap-2 sm:gap-2">
          {provider.isTestMode ? (
            <>
              <Button variant="outline" onClick={() => pay("failure")} disabled={busy}>
                {running === "failure" ? <Loader2Icon className="animate-spin" /> : <XCircleIcon />}
                Simulate failure
              </Button>
              <Button onClick={() => pay("success")} disabled={busy}>
                {running === "success" ? <Loader2Icon className="animate-spin" /> : <CheckCircle2Icon />}
                Pay (simulate success)
              </Button>
            </>
          ) : (
            <Button onClick={() => pay("success")} disabled={busy}>
              {busy ? <Loader2Icon className="animate-spin" /> : <CheckCircle2Icon />}
              Pay {pkg.price === 0 ? "" : formatPKRFull(pkg.price)}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
