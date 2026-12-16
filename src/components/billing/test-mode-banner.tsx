import { FlaskConicalIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shown wherever a test-mode (mock) payment provider is in use. */
export function TestModeBanner({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200",
        className,
      )}
    >
      <FlaskConicalIcon className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-semibold">Test mode</span>
        {compact
          ? ": payments are simulated. No money is charged."
          : ": payments go through a mock gateway and are simulated. No real money is charged, and you can choose whether a payment succeeds or fails."}
      </p>
    </div>
  );
}

export function TestBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-1.5 text-[10px] font-semibold tracking-wide text-amber-800 uppercase dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300",
        className,
      )}
    >
      Test
    </span>
  );
}
