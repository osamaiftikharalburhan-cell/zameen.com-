import { Building2Icon } from "lucide-react";
import Link from "next/link";

import { SITE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold", className)}>
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Building2Icon className="size-5" />
      </span>
      <span className="font-heading text-lg font-bold tracking-tight">{SITE_NAME}</span>
    </Link>
  );
}
