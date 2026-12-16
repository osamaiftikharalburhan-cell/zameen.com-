"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckIcon, Loader2Icon, LogInIcon, SendIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/auth/form-error";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ApiErrorBody } from "@/lib/api";
import {
  addDays,
  inquirySchema,
  MAX_VISIT_DAYS_AHEAD,
  todayInPakistan,
  type InquiryInput,
} from "@/lib/validations/inquiry";

type InquiryFormProps =
  | { state: "guest"; loginHref: string }
  | { state: "owner" }
  | {
      state: "ready";
      propertyId: string;
      propertyTitle: string;
      defaultPhone: string;
    };

export function InquiryForm(props: InquiryFormProps) {
  if (props.state === "guest") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Log in to message the agent and request a visit. We&apos;ll bring you right back here.
        </p>
        <Button asChild>
          <Link href={props.loginHref}>
            <LogInIcon />
            Log in to contact the agent
          </Link>
        </Button>
      </div>
    );
  }

  if (props.state === "owner") {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        This is your listing. Buyer inquiries will appear in your notifications.
      </p>
    );
  }

  return <ReadyForm {...props} />;
}

function ReadyForm({
  propertyId,
  propertyTitle,
  defaultPhone,
}: Extract<InquiryFormProps, { state: "ready" }>) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [sent, setSent] = useState(false);
  // Computed once on mount; the server re-validates anyway.
  const [today] = useState(todayInPakistan);

  const defaultValues: InquiryInput = {
    message: `Hi, I'm interested in "${propertyTitle}". Please share more details and let me know when I can visit.`,
    phone: defaultPhone,
    visitDate: "",
  };

  const form = useForm<InquiryInput>({
    resolver: zodResolver(inquirySchema),
    defaultValues,
  });

  async function onSubmit(values: InquiryInput) {
    setFormError(undefined);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
        if (body?.fieldErrors) {
          for (const [field, message] of Object.entries(body.fieldErrors)) {
            form.setError(field as keyof InquiryInput, { message });
          }
        }
        setFormError(body?.error ?? "Something went wrong. Please try again.");
        return;
      }
      toast.success("Your message has been sent to the agent.");
      setSent(true);
      form.reset(defaultValues);
    } catch {
      setFormError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-primary/30 bg-accent/40 p-6 text-center">
        <CircleCheckIcon className="size-10 text-primary" />
        <div>
          <p className="font-semibold">Inquiry sent!</p>
          <p className="text-sm text-muted-foreground">
            The agent has been notified and will contact you on your phone number soon.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormError message={formError} />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea rows={4} maxLength={1000} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Your phone</FormLabel>
                <FormControl>
                  <Input type="tel" autoComplete="tel" placeholder="03001234567" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="visitDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Preferred visit date{" "}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    min={today}
                    max={addDays(today, MAX_VISIT_DAYS_AHEAD)}
                    {...field}
                  />
                </FormControl>
                <FormDescription>Leave empty if you just have a question.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
          {submitting ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
          Send inquiry
        </Button>
      </form>
    </Form>
  );
}
