"use client";

import { CheckCheckIcon, Loader2Icon } from "lucide-react";

import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { resolvePropertyReports } from "@/lib/admin-actions";

/** Closes all open reports on a listing without changing the listing. */
export function ResolveReportsButton({ propertyId }: { propertyId: string }) {
  const { pending, run } = useAdminAction();
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => resolvePropertyReports(propertyId))}>
      {pending ? <Loader2Icon className="animate-spin" /> : <CheckCheckIcon />}
      Mark resolved
    </Button>
  );
}
