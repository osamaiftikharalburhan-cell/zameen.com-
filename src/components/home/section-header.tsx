import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

type SectionHeaderProps = {
  title: string;
  description?: string;
  action?: { label: string; href: string };
};

/** Centered section heading with an optional subtitle and link below it. */
export function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="mx-auto mb-8 flex max-w-2xl flex-col items-center gap-3 text-center sm:mb-10">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h2>
        {description && <p className="text-pretty text-muted-foreground">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="group flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {action.label}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
