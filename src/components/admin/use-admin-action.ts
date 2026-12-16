"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { AdminActionResult } from "@/lib/admin-actions";

type RunOptions = {
  onSuccess?: () => void;
  /** Called with a failed result (e.g. to show field errors). A toast is shown either way. */
  onError?: (result: Extract<AdminActionResult, { ok: false }>) => void;
};

/**
 * Runs an admin server action with a pending state and a toast for the result.
 * The actions revalidate /admin, so the page re-renders with fresh data on its own.
 */
export function useAdminAction() {
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<AdminActionResult>, options: RunOptions = {}) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          toast.success(result.message);
          options.onSuccess?.();
        } else {
          toast.error(result.error);
          options.onError?.(result);
        }
      } catch {
        toast.error("Network error — please try again.");
      }
    });
  }

  return { pending, run };
}
