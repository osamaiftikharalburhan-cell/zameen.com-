"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FlagIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/auth/form-error";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import type { ApiErrorBody } from "@/lib/api";
import { REPORT_REASON_LABELS } from "@/lib/constants";
import { REPORT_REASON_VALUES, reportSchema, type ReportInput } from "@/lib/validations/report";
import { cn } from "@/lib/utils";

type ReportDialogProps = {
  propertyId: string;
  isLoggedIn: boolean;
  /** Where to send logged-out users (login with a callback back here). */
  loginHref: string;
};

export function ReportDialog({ propertyId, isLoggedIn, loginHref }: ReportDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();

  const form = useForm<ReportInput>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: undefined, details: "" },
  });
  const reason = useWatch({ control: form.control, name: "reason" });

  if (!isLoggedIn) {
    return (
      <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
        <Link href={loginHref}>
          <FlagIcon />
          Report
        </Link>
      </Button>
    );
  }

  async function onSubmit(values: ReportInput) {
    setFormError(undefined);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
        if (body?.fieldErrors) {
          for (const [field, message] of Object.entries(body.fieldErrors)) {
            form.setError(field as keyof ReportInput, { message });
          }
        }
        setFormError(body?.error ?? "Something went wrong. Please try again.");
        return;
      }
      toast.success("Thanks for letting us know. Our team will review this listing.");
      form.reset();
      setOpen(false);
    } catch {
      setFormError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setFormError(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <FlagIcon />
          Report
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>
            Tell us what&apos;s wrong. Reports are private — the agent won&apos;t see who sent them.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormError message={formError} />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <div role="radiogroup" aria-label="Reason" className="grid gap-2">
                    {REPORT_REASON_VALUES.map((value) => (
                      <label
                        key={value}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-accent/50",
                          field.value === value && "border-primary bg-accent/50",
                        )}
                      >
                        <input
                          type="radio"
                          name={field.name}
                          value={value}
                          checked={field.value === value}
                          onChange={() => field.onChange(value)}
                          onBlur={field.onBlur}
                          className="size-4 accent-primary"
                        />
                        {REPORT_REASON_LABELS[value]}
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="details"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Details{" "}
                    {reason !== "OTHER" && (
                      <span className="font-normal text-muted-foreground">(optional)</span>
                    )}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      maxLength={500}
                      placeholder="Anything that helps us check the listing"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={submitting}>
                {submitting ? <Loader2Icon className="animate-spin" /> : <FlagIcon />}
                Submit report
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
