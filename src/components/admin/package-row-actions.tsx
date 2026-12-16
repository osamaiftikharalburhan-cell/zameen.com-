"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deletePackage, setPackageActive } from "@/lib/admin-actions";
import { cn } from "@/lib/utils";

export function PackageActiveToggle({ packageId, name, active }: { packageId: string; name: string; active: boolean }) {
  const { pending, run } = useAdminAction();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`${name} is active`}
      disabled={pending}
      onClick={() => run(() => setPackageActive(packageId, !active))}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
        active ? "bg-primary" : "bg-input",
      )}
    >
      <span
        className={cn(
          "inline-block size-5 rounded-full bg-background shadow transition-transform",
          active ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

export function DeletePackageButton({
  packageId,
  name,
  subscriptions,
}: {
  packageId: string;
  name: string;
  subscriptions: number;
}) {
  const { pending, run } = useAdminAction();
  const [open, setOpen] = useState(false);
  const inUse = subscriptions > 0;

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`} className="text-destructive hover:text-destructive">
          <Trash2Icon />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{inUse ? `"${name}" is in use` : `Delete "${name}"?`}</DialogTitle>
          <DialogDescription>
            {inUse
              ? `This package has ${subscriptions} ${subscriptions === 1 ? "subscription" : "subscriptions"}, so it can't be deleted without losing billing history. Turn it off with the Active switch instead.`
              : "This package will be permanently removed. This can't be undone."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {inUse ? "Close" : "Cancel"}
            </Button>
          </DialogClose>
          {!inUse && (
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => deletePackage(packageId), { onSuccess: () => setOpen(false) })}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
              Delete
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
