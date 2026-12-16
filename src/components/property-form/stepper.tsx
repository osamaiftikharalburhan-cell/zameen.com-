"use client";

import { CheckIcon } from "lucide-react";

import { FORM_STEPS } from "@/components/property-form/steps";
import { cn } from "@/lib/utils";

type StepperProps = {
  current: number;
  /** Highest step index the user has reached; earlier steps are clickable. */
  maxReached: number;
  onStepClick: (index: number) => void;
};

export function Stepper({ current, maxReached, onStepClick }: StepperProps) {
  const step = FORM_STEPS[current];
  const progress = ((current + 1) / FORM_STEPS.length) * 100;

  return (
    <nav aria-label="Form progress">
      {/* Mobile: compact progress bar */}
      <div className="sm:hidden">
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-semibold">{step?.title}</span>
          <span className="text-muted-foreground">
            Step {current + 1} of {FORM_STEPS.length}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Desktop: full stepper */}
      <ol className="hidden items-center sm:flex">
        {FORM_STEPS.map((s, index) => {
          const done = index < current;
          const active = index === current;
          const clickable = index <= maxReached && index !== current;
          const Icon = s.icon;
          return (
            <li key={s.id} className={cn("flex items-center", index < FORM_STEPS.length - 1 && "flex-1")}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => onStepClick(index)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-md p-1 text-left text-sm transition-colors",
                  clickable && "hover:bg-accent",
                  !clickable && !active && "cursor-default",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full border-2",
                    active && "border-primary bg-primary text-primary-foreground",
                    done && "border-primary bg-primary/10 text-primary",
                    !active && !done && "border-border text-muted-foreground",
                  )}
                >
                  {done ? <CheckIcon className="size-4" /> : <Icon className="size-4" />}
                </span>
                <span className="hidden lg:block">
                  <span className={cn("block font-medium", !active && !done && "text-muted-foreground")}>
                    {s.title}
                  </span>
                </span>
              </button>
              {index < FORM_STEPS.length - 1 && (
                <span
                  aria-hidden
                  className={cn("mx-2 h-0.5 flex-1 rounded", index < current ? "bg-primary" : "bg-border")}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
