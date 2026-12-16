"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckIcon, Loader2Icon, LogInIcon, SendIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormError } from "@/components/auth/form-error";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ApiErrorBody } from "@/lib/api";
import { projectInquirySchema, type ProjectInquiryInput } from "@/lib/validations/project";

type ProjectInquiryFormProps = {
  projectId: string;
  projectName: string;
  defaultPhone: string;
  /** Set for logged-out visitors, who must log in first. */
  loginHref: string | null;
};

export function ProjectInquiryForm({ projectId, projectName, defaultPhone, loginHref }: ProjectInquiryFormProps) {
  const [formError, setFormError] = useState<string>();
  const [sent, setSent] = useState(false);
  const form = useForm<ProjectInquiryInput>({
    resolver: zodResolver(projectInquirySchema),
    defaultValues: {
      message: `Hi, I'm interested in ${projectName}. Please share availability and the payment plan.`,
      phone: defaultPhone,
    },
  });
  const submitting = form.formState.isSubmitting;

  if (loginHref) {
    return (
      <Button asChild className="w-full">
        <Link href={loginHref}>
          <LogInIcon />
          Log in to contact developer
        </Link>
      </Button>
    );
  }

  async function onSubmit(values: ProjectInquiryInput) {
    setFormError(undefined);
    try {
      const res = await fetch(`/api/projects/${projectId}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
        for (const [field, message] of Object.entries(body?.fieldErrors ?? {})) {
          form.setError(field as keyof ProjectInquiryInput, { message });
        }
        setFormError(body?.error ?? "Something went wrong. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setFormError("Network error. Please check your connection and try again.");
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-2 rounded-lg border border-primary/30 bg-accent/40 p-6 text-center"
      >
        <CircleCheckIcon className="size-10 text-primary" />
        <p className="font-semibold">Inquiry sent</p>
        <p className="text-sm text-muted-foreground">You&apos;ll be contacted on the phone number you gave.</p>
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
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your phone</FormLabel>
              <FormControl>
                <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="03001234567" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
          Send inquiry
        </Button>
      </form>
    </Form>
  );
}
