"use client";

import { Loader2Icon, NotebookPenIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { updateLeadNotes, updateLeadStatus, type LeadActionResult } from "@/lib/lead-actions";
import { INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/lib/validations/lead";

function useLeadAction() {
  const [pending, startTransition] = useTransition();
  function run(action: () => Promise<LeadActionResult>, onSuccess?: () => void) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          toast.success(result.message);
          onSuccess?.();
        } else {
          toast.error(result.error);
        }
      } catch {
        toast.error("Network error — please try again.");
      }
    });
  }
  return { pending, run };
}

export function LeadStatusSelect({
  inquiryId,
  status,
  buyerName,
}: {
  inquiryId: string;
  status: (typeof INQUIRY_STATUSES)[number];
  buyerName: string;
}) {
  const { pending, run } = useLeadAction();
  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(value) => {
        if (value !== status) run(() => updateLeadStatus(inquiryId, value));
      }}
    >
      <SelectTrigger size="sm" className="w-[124px]" aria-label={`Status of the lead from ${buyerName}`}>
        {pending ? <Loader2Icon className="animate-spin" /> : null}
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {INQUIRY_STATUSES.map((value) => (
          <SelectItem key={value} value={value}>
            {INQUIRY_STATUS_LABELS[value]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function LeadNotesDialog({
  inquiryId,
  notes,
  buyerName,
}: {
  inquiryId: string;
  notes: string | null;
  buyerName: string;
}) {
  const id = useId();
  const { pending, run } = useLeadAction();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(notes ?? "");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (next) setDraft(notes ?? "");
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="h-auto justify-start px-2 py-1 text-left font-normal">
          <NotebookPenIcon className="shrink-0" />
          <span className="line-clamp-2 max-w-48 text-xs whitespace-normal text-muted-foreground">
            {notes ? notes : "Add note"}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => updateLeadNotes(inquiryId, draft), () => setOpen(false));
          }}
        >
          <DialogHeader>
            <DialogTitle>Notes on {buyerName}</DialogTitle>
            <DialogDescription>Private to you — buyers never see these notes.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`${id}-notes`}>Notes</Label>
            <Textarea
              id={`${id}-notes`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={6}
              maxLength={2000}
              placeholder="e.g. Called on Monday, wants a visit on Saturday morning. Budget 2.5 Cr."
            />
            <p className="text-right text-xs text-muted-foreground">{draft.length}/2000</p>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" />}
              Save notes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
