"use client";

import { ErrorState } from "@/components/layout/error-state";

/** Keeps the admin navigation visible when one admin page fails. */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState error={error} reset={reset} homeHref="/admin" homeLabel="Back to admin overview" />;
}
