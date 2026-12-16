import type { InquiryStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STYLES: Record<InquiryStatus, string> = {
  NEW: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300",
  CONTACTED: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300",
  CLOSED: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-500/40 dark:bg-slate-500/10 dark:text-slate-300",
};

/** Labels can differ by audience: an agent sees "New", a buyer sees "Sent". */
export function InquiryStatusBadge({
  status,
  label,
  className,
}: {
  status: InquiryStatus;
  label: string;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(STYLES[status], className)}>
      {label}
    </Badge>
  );
}
