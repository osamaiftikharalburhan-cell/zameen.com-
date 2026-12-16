"use client";

import type { Role } from "@prisma/client";
import { BanIcon, Loader2Icon, ShieldCheckIcon } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setUserBlocked, setUserRole } from "@/lib/admin-actions";

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "BUYER", label: "Buyer" },
  { value: "AGENT", label: "Agent" },
  { value: "ADMIN", label: "Admin" },
];

export function RoleSelect({
  userId,
  name,
  role,
  disabled,
}: {
  userId: string;
  name: string;
  role: Role;
  /** True for the signed-in admin's own row. */
  disabled?: boolean;
}) {
  const { pending, run } = useAdminAction();

  return (
    <Select
      value={role}
      disabled={disabled || pending}
      onValueChange={(value) => {
        if (value !== role) run(() => setUserRole(userId, value));
      }}
    >
      <SelectTrigger size="sm" className="w-[110px]" aria-label={`Role for ${name}`}>
        {pending ? <Loader2Icon className="animate-spin" /> : null}
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLE_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Block asks for confirmation; unblock happens straight away. */
export function BlockToggle({
  userId,
  name,
  blocked,
  disabled,
}: {
  userId: string;
  name: string;
  blocked: boolean;
  disabled?: boolean;
}) {
  const { pending, run } = useAdminAction();
  const [open, setOpen] = useState(false);

  if (blocked) {
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || pending}
        onClick={() => run(() => setUserBlocked(userId, false))}
      >
        {pending ? <Loader2Icon className="animate-spin" /> : <ShieldCheckIcon />}
        Unblock
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={disabled} className="text-destructive hover:text-destructive">
          <BanIcon />
          Block
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Block {name}?</DialogTitle>
          <DialogDescription>
            They won&apos;t be able to log in, and any open session loses access on its next request.
            Their listings stay as they are. You can unblock them at any time.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => run(() => setUserBlocked(userId, true), { onSuccess: () => setOpen(false) })}
          >
            {pending ? <Loader2Icon className="animate-spin" /> : <BanIcon />}
            Block user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
