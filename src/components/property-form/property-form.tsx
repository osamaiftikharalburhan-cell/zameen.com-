"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, ArrowRightIcon, Loader2Icon, SendIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useForm, type DefaultValues, type FieldErrors } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/auth/form-error";
import { BasicInfoStep } from "@/components/property-form/basic-info-step";
import { DetailsStep } from "@/components/property-form/details-step";
import { ImageUploader } from "@/components/property-form/image-uploader";
import { LocationStep } from "@/components/property-form/location-step";
import { ReviewStep } from "@/components/property-form/review-step";
import { Stepper } from "@/components/property-form/stepper";
import { FORM_STEPS, stepIndexOfField } from "@/components/property-form/steps";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormField, FormItem, FormMessage } from "@/components/ui/form";
import type { ApiErrorBody } from "@/lib/api";
import {
  PROPERTY_STEP_FIELDS,
  propertySchema,
  type PropertyField,
  type PropertyInput,
} from "@/lib/validations/property";

const EMPTY_VALUES: DefaultValues<PropertyInput> = {
  purpose: "SALE",
  type: "HOUSE",
  title: "",
  description: "",
  price: undefined,
  city: undefined,
  locality: "",
  address: null,
  latitude: null,
  longitude: null,
  area: undefined,
  areaUnit: "MARLA",
  bedrooms: null,
  bathrooms: null,
  features: [],
  images: [],
};

type PropertyFormProps =
  | { mode: "create"; propertyId?: undefined; defaultValues?: undefined; isAdmin: boolean }
  | { mode: "edit"; propertyId: string; defaultValues: PropertyInput; isAdmin: boolean };

export function PropertyForm({ mode, propertyId, defaultValues, isAdmin }: PropertyFormProps) {
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(mode === "edit" ? FORM_STEPS.length - 1 : 0);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Set when the API rejects a new listing for being over the plan's limit.
  const [upgradeUrl, setUpgradeUrl] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const form = useForm<PropertyInput>({
    resolver: zodResolver(propertySchema),
    defaultValues: defaultValues ?? EMPTY_VALUES,
    mode: "onTouched",
  });

  const isLastStep = step === FORM_STEPS.length - 1;
  const current = FORM_STEPS[step]!;

  function goTo(index: number) {
    setStep(index);
    setMaxReached((m) => Math.max(m, index));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleNext() {
    if (current.id !== "review") {
      if (current.id === "images" && uploading) {
        toast.info("Please wait for the photos to finish uploading.");
        return;
      }
      const fields = [...PROPERTY_STEP_FIELDS[current.id]] as PropertyField[];
      const valid = await form.trigger(fields, { shouldFocus: true });
      if (!valid) return;
    }
    goTo(step + 1);
  }

  function jumpToFirstError(fields: string[]) {
    const indexes = fields.map(stepIndexOfField).filter((i) => i >= 0);
    if (indexes.length > 0) goTo(Math.min(...indexes));
  }

  async function onSubmit(values: PropertyInput) {
    if (uploading) {
      toast.info("Please wait for the photos to finish uploading.");
      return;
    }
    setFormError(undefined);
    setUpgradeUrl(undefined);
    setSubmitting(true);
    try {
      const res = await fetch(mode === "create" ? "/api/properties" : `/api/properties/${propertyId}`, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
        if (body?.fieldErrors) {
          for (const [field, message] of Object.entries(body.fieldErrors)) {
            form.setError(field as PropertyField, { message });
          }
          jumpToFirstError(Object.keys(body.fieldErrors));
        }
        setFormError(body?.error ?? "Something went wrong. Please try again.");
        setUpgradeUrl(body?.code === "LISTING_LIMIT" ? (body.upgradeUrl ?? "/pricing") : undefined);
        return;
      }

      toast.success(
        mode === "create"
          ? "Property submitted! It will go live after admin approval."
          : "Changes saved.",
      );
      router.push("/dashboard/properties");
      router.refresh();
    } catch {
      setFormError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function onInvalid(errors: FieldErrors<PropertyInput>) {
    jumpToFirstError(Object.keys(errors));
    toast.error("Some details are missing or invalid.");
  }

  const handleUploadingChange = useCallback((busy: boolean) => setUploading(busy), []);

  const reviewNote =
    mode === "create"
      ? "After you submit, our team will review your listing. It will appear on the site once approved."
      : isAdmin
        ? "You are editing as an admin. The listing keeps its current status."
        : "Saving changes sends this listing back for review. It will be hidden until an admin approves it again.";

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-6">
      <Stepper current={step} maxReached={maxReached} onStepClick={goTo} />

      <Form {...form}>
        <form
          noValidate
          onSubmit={
            isLastStep
              ? form.handleSubmit(onSubmit, onInvalid)
              : (event) => {
                  // Pressing Enter on an earlier step moves forward instead of submitting.
                  event.preventDefault();
                  void handleNext();
                }
          }
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{current.title}</CardTitle>
              <CardDescription>{current.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormError message={formError}>
                {upgradeUrl && (
                  <Link href={upgradeUrl} className="font-semibold underline underline-offset-4">
                    See plans and upgrade
                  </Link>
                )}
              </FormError>

              {current.id === "basic" && <BasicInfoStep />}
              {current.id === "location" && <LocationStep />}
              {current.id === "details" && <DetailsStep />}
              {current.id === "images" && (
                <FormField
                  control={form.control}
                  name="images"
                  render={() => (
                    <FormItem>
                      <ImageUploader onUploadingChange={handleUploadingChange} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {current.id === "review" && <ReviewStep onEditStep={goTo} reviewNote={reviewNote} />}

              <div className="flex items-center justify-between gap-3 border-t pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => goTo(step - 1)}
                  disabled={step === 0 || submitting}
                >
                  <ArrowLeftIcon />
                  Back
                </Button>

                {isLastStep ? (
                  <Button key="submit" type="submit" disabled={submitting || uploading}>
                    {submitting ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
                    {mode === "create" ? "Submit for review" : "Save changes"}
                  </Button>
                ) : (
                  <Button key="next" type="submit" disabled={current.id === "images" && uploading}>
                    {current.id === "images" && uploading ? (
                      <Loader2Icon className="animate-spin" />
                    ) : null}
                    Next
                    <ArrowRightIcon />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}
