"use client";

import { InfoIcon, MapPinIcon, PencilIcon } from "lucide-react";
import Image from "next/image";
import { useFormContext, useWatch } from "react-hook-form";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AREA_UNIT_OPTIONS, PROPERTY_TYPE_LABELS, PURPOSE_LABELS } from "@/lib/constants";
import { formatPKR, formatPKRFull } from "@/lib/utils";
import type { PropertyInput } from "@/lib/validations/property";

function Section({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
          <PencilIcon />
          Edit
        </Button>
      </div>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

export function ReviewStep({
  onEditStep,
  reviewNote,
}: {
  onEditStep: (index: number) => void;
  reviewNote: string;
}) {
  const form = useFormContext<PropertyInput>();
  const v = useWatch({ control: form.control });
  const images = v.images ?? [];
  const unit = AREA_UNIT_OPTIONS.find((u) => u.value === v.areaUnit)?.label ?? "";

  return (
    <div className="space-y-4">
      <div className="flex gap-3 rounded-lg border border-primary/30 bg-accent p-4 text-sm text-accent-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        <p>{reviewNote}</p>
      </div>

      <Section title="Basic info" onEdit={() => onEditStep(0)}>
        <div className="mb-2 flex flex-wrap gap-2">
          {v.purpose && <Badge variant="secondary">{PURPOSE_LABELS[v.purpose]}</Badge>}
          {v.type && <Badge variant="secondary">{PROPERTY_TYPE_LABELS[v.type]}</Badge>}
        </div>
        <p className="font-semibold">{v.title}</p>
        <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line text-muted-foreground">
          {v.description}
        </p>
        {typeof v.price === "number" && (
          <p className="mt-3 text-lg font-bold text-primary">
            {formatPKR(v.price)}
            {v.purpose === "RENT" && <span className="text-sm font-normal"> /month</span>}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              ({formatPKRFull(v.price)})
            </span>
          </p>
        )}
      </Section>

      <Section title="Location" onEdit={() => onEditStep(1)}>
        <p className="flex items-center gap-1.5 text-sm">
          <MapPinIcon className="size-4 text-muted-foreground" />
          {[v.address, v.locality, v.city].filter(Boolean).join(", ")}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {v.latitude != null && v.longitude != null
            ? `Map pin: ${v.latitude.toFixed(5)}, ${v.longitude.toFixed(5)}`
            : "No map pin"}
        </p>
      </Section>

      <Section title="Details" onEdit={() => onEditStep(2)}>
        <dl>
          <Row label="Area" value={`${v.area ?? "—"} ${unit}`} />
          {v.type !== "PLOT" && (
            <>
              <Row label="Bedrooms" value={v.bedrooms ?? "—"} />
              <Row label="Bathrooms" value={v.bathrooms ?? "—"} />
            </>
          )}
        </dl>
        {v.features && v.features.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {v.features.map((f) => (
              <Badge key={f} variant="outline">
                {f}
              </Badge>
            ))}
          </div>
        )}
      </Section>

      <Section title={`Photos (${images.length})`} onEdit={() => onEditStep(3)}>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {images.map((image, index) =>
            image?.url ? (
              <div key={image.url} className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                <Image src={image.url} alt={`Photo ${index + 1}`} fill sizes="160px" className="object-cover" />
                {index === 0 && <Badge className="absolute top-1 left-1 px-1.5 text-[10px]">Cover</Badge>}
              </div>
            ) : null,
          )}
        </div>
      </Section>
    </div>
  );
}
