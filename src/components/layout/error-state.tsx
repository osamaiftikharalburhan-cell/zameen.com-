"use client";

import { RotateCcwIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

type ErrorStateProps = {
  error: Error & { digest?: string };
  reset: () => void;
  /** Where the secondary button goes, e.g. "/dashboard". */
  homeHref?: string;
  homeLabel?: string;
};

/** Shared body of the error.tsx boundaries: what happened + a way out. */
export function ErrorState({ error, reset, homeHref = "/", homeLabel = "Go to homepage" }: ErrorStateProps) {
  useEffect(() => {
    // The full error is in the server logs; the digest lets support match them up.
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlertIcon className="size-7" />
      </span>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">This page couldn&apos;t load</h1>
        <p className="text-muted-foreground">
          Something went wrong on our side. Try again, and if it keeps happening, come back in a few minutes.
        </p>
        {error.digest && (
          <p className="pt-1 font-mono text-xs text-muted-foreground">Error reference: {error.digest}</p>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={reset}>
          <RotateCcwIcon />
          Try again
        </Button>
        <Button variant="outline" asChild>
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
