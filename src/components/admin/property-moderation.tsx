"use client";

import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { useId, useState } from "react";

import { useAdminAction } from "@/components/admin/use-admin-action";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { approveProperty, rejectProperty } from "@/lib/admin-actions";
import { rejectReasonSchema } from "@/lib/validations/admin";

export function ApproveButton({ propertyId }: { propertyId: string }) {
  const { pending, run } = useAdminAction();
  return (
    <Button size="sm" onClick={() => run(() => approveProperty(propertyId))} disabled={pending}>
      {pending ? <Loader2Icon className="animate-spin" /> : <CheckIcon />}
      Approve
    </Button>
  );
}

const QUICK_REASONS = [
  "Photos are missing, blurry or not of this property.",
  "Price looks incorrect for this property.",
  "Details are incomplete or contradictory.",
  "This looks like a duplicate of another listing.",
];

/** Reject with a required reason; the reason is sent to the agent in a notification. */
export function RejectDialog({
  propertyId,
  title,
  triggerLabel = "Reject",
}: {
  propertyId: string;
  title: string;
  triggerLabel?: string;
}) {
  const id = useId();
  const { pending, run } = useAdminAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = rejectReasonSchema.safeParse(reason);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    run(() => rejectProperty(propertyId, parsed.data), {
      onSuccess: () => {
        setOpen(false);
        setReason("");
      },
      onError: (result) => setError(result.fieldErrors?.reason),
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-destructive hover:text-destructive">
          <XIcon />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <DialogHeader>
            <DialogTitle>Reject this listing?</DialogTitle>
            <DialogDescription>
              &ldquo;{title}&rdquo; will be hidden from the site. The agent will see your reason and can edit
              the listing to resubmit it.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor={`${id}-reason`}>Reason</Label>
            <Textarea
              id={`${id}-reason`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Explain what needs to be fixed…"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
              <p id={`${id}-error`} className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setReason(quick)}
                  className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  {quick}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" /> : <XIcon />}
              Reject listing
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
