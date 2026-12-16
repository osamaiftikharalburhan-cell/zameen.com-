"use client";

import { CheckCheckIcon, CheckIcon, Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { markAllNotificationsRead, markNotificationRead } from "@/components/notifications/notification-client";
import { Button } from "@/components/ui/button";

function useRefreshingAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      // Re-renders this page and the navbar bell with fresh counts.
      startTransition(() => router.refresh());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return { pending: busy || refreshing, run };
}

export function MarkAllReadButton({ disabled }: { disabled: boolean }) {
  const { pending, run } = useRefreshingAction();
  return (
    <Button variant="outline" size="sm" disabled={disabled || pending} onClick={() => void run(markAllNotificationsRead)}>
      {pending ? <Loader2Icon className="animate-spin" /> : <CheckCheckIcon />}
      Mark all as read
    </Button>
  );
}

export function MarkReadButton({ id, title }: { id: string; title: string }) {
  const { pending, run } = useRefreshingAction();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => void run(() => markNotificationRead(id))}
      aria-label={`Mark "${title}" as read`}
    >
      {pending ? <Loader2Icon className="animate-spin" /> : <CheckIcon />}
      Mark read
    </Button>
  );
}
