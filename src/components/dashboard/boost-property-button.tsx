"use client";

import type { PropertyStatus } from "@prisma/client";
import { Loader2Icon, RocketIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/auth/form-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { boostProperty } from "@/lib/billing-actions";

type BoostPropertyButtonProps = {
  propertyId: string;
  title: string;
  status: PropertyStatus;
  /** Formatted end date when the listing is featured right now. */
  featuredUntilLabel: string | null;
  /** Featured slots left on the active plan; null without a plan. */
  slotsLeft: number | null;
  planName: string | null;
  boostDays: number;
};

export function BoostPropertyButton({
  propertyId,
  title,
  status,
  featuredUntilLabel,
  slotsLeft,
  planName,
  boostDays,
}: BoostPropertyButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [upgradeUrl, setUpgradeUrl] = useState<string>();
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);

  if (featuredUntilLabel) {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-label={`Featured until ${featuredUntilLabel}`} title={`Featured until ${featuredUntilLabel}`}>
        <RocketIcon className="text-amber-500" />
      </Button>
    );
  }

  if (status !== "APPROVED") {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-label="Only live listings can be featured" title="Only live (approved) listings can be featured">
        <RocketIcon />
      </Button>
    );
  }

  const hasSlots = slotsLeft !== null && slotsLeft > 0;

  function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await boostProperty(propertyId);
        if (result.ok) {
          toast.success(result.message);
          setOpen(false);
          router.refresh();
        } else {
          setError(result.error);
          setUpgradeUrl(result.upgradeUrl);
        }
      } catch {
        setError("Network error. Please try again.");
      } finally {
        inFlight.current = false;
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (next) {
          setError(undefined);
          setUpgradeUrl(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Boost ${title}`} title="Boost / feature this property">
          <RocketIcon />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Feature this property</DialogTitle>
          <DialogDescription>
            &ldquo;{title}&rdquo; will appear in the Featured section on the homepage and at the top of search
            results for {boostDays} days.
          </DialogDescription>
        </DialogHeader>

        {hasSlots ? (
          <p className="text-sm">
            This uses <span className="font-semibold">1</span> of your{" "}
            <span className="font-semibold">{slotsLeft}</span> remaining featured{" "}
            {slotsLeft === 1 ? "slot" : "slots"}
            {planName ? ` on the ${planName} plan` : ""}.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {slotsLeft === null
              ? "Featured slots come with a paid package. Buy one to boost your listings."
              : `You've used all featured slots of your ${planName ?? "current"} plan. Renew or upgrade to get more.`}
          </p>
        )}

        <FormError message={error} />

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              Cancel
            </Button>
          </DialogClose>
          {hasSlots && !upgradeUrl ? (
            <Button onClick={confirm} disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" /> : <RocketIcon />}
              Feature for {boostDays} days
            </Button>
          ) : (
            <Button asChild>
              <Link href={upgradeUrl ?? "/pricing"}>See plans</Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
