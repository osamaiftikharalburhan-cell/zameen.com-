"use client";

import { useEffect } from "react";

import { SITE_NAME } from "@/lib/constants";
import { fontVariables } from "@/lib/fonts";

import "./globals.css";

/**
 * Last-resort boundary: replaces the root layout when the layout itself fails
 * (e.g. the database is down while loading the session). It renders its own
 * <html>/<body> and avoids app components, which may be what broke.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-screen items-center justify-center bg-background p-4 font-sans text-foreground antialiased">
        <main role="alert" className="max-w-md space-y-4 text-center">
          <p className="text-sm font-semibold text-primary">{SITE_NAME}</p>
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-muted-foreground">
            The site hit an unexpected error. Please try again in a moment.
          </p>
          {error.digest && (
            <p className="font-mono text-xs text-muted-foreground">Error reference: {error.digest}</p>
          )}
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Try again
            </button>
            {/* A full page load on purpose: client navigation may be what's broken. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent">
              Go to homepage
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
