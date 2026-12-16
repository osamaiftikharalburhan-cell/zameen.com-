"use client";

import { ErrorState } from "@/components/layout/error-state";

/** Catches errors in any page below the root layout (navbar and footer stay visible). */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState error={error} reset={reset} />;
}
