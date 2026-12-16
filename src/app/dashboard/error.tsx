"use client";

import { ErrorState } from "@/components/layout/error-state";

/** Keeps the dashboard sidebar visible when one dashboard page fails. */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState error={error} reset={reset} homeHref="/dashboard" homeLabel="Back to dashboard" />;
}
