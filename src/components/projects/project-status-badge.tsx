import type { ProjectStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ProjectStatus, string> = {
  UPCOMING: "border-sky-300 bg-sky-50 text-sky-800",
  ONGOING: "border-amber-300 bg-amber-50 text-amber-800",
  COMPLETED: "border-emerald-300 bg-emerald-50 text-emerald-800",
};

export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STATUS_STYLES[status], className)}>
      {PROJECT_STATUS_LABELS[status]}
    </Badge>
  );
}
