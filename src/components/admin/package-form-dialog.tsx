"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PencilIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useAdminAction } from "@/components/admin/use-admin-action";
import { NumberInput } from "@/components/property-form/number-input";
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createPackage, updatePackage } from "@/lib/admin-actions";
import { formatPKR } from "@/lib/utils";
import { packageSchema, type PackageInput } from "@/lib/validations/admin";

type PackageFormDialogProps =
  | { mode: "create" }
  | { mode: "edit"; packageId: string; initial: PackageInput };

const EMPTY: PackageInput = {
  name: "",
  // NumberInput hands `undefined` to RHF when cleared; Zod reports "Enter …".
  price: undefined as unknown as number,
  durationDays: 30,
  maxListings: 10,
  featuredSlots: 0,
  isActive: true,
};

const NUMBER_FIELDS = [
  { name: "price", label: "Price (PKR)", description: "Whole rupees. 0 for a free package." },
  { name: "durationDays", label: "Duration (days)", description: undefined },
  { name: "maxListings", label: "Max listings", description: "Live listings allowed at once." },
  { name: "featuredSlots", label: "Featured slots", description: "Listings that can be featured." },
] as const;

export function PackageFormDialog(props: PackageFormDialogProps) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAdminAction();
  const initial = props.mode === "edit" ? props.initial : EMPTY;

  const form = useForm<PackageInput>({
    resolver: zodResolver(packageSchema),
    defaultValues: initial,
  });

  function onOpenChange(next: boolean) {
    if (pending) return;
    if (next) form.reset(initial);
    setOpen(next);
  }

  function onSubmit(values: PackageInput) {
    run(() => (props.mode === "edit" ? updatePackage(props.packageId, values) : createPackage(values)), {
      onSuccess: () => setOpen(false),
      onError: (result) => {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof PackageInput, { message });
        }
      },
    });
  }

  const price = form.watch("price");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {props.mode === "create" ? (
          <Button>
            <PlusIcon />
            New package
          </Button>
        ) : (
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${props.initial.name}`}>
            <PencilIcon />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <DialogHeader>
              <DialogTitle>{props.mode === "create" ? "New package" : "Edit package"}</DialogTitle>
              <DialogDescription>Packages are the plans agents can buy to post and feature listings.</DialogDescription>
            </DialogHeader>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Gold" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              {NUMBER_FIELDS.map((meta) => (
                <FormField
                  key={meta.name}
                  control={form.control}
                  name={meta.name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{meta.label}</FormLabel>
                      <FormControl>
                        <NumberInput
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={field.value}
                          onValueChange={(value) => field.onChange(value)}
                        />
                      </FormControl>
                      {meta.name === "price" && typeof price === "number" ? (
                        <FormDescription>{formatPKR(price)}</FormDescription>
                      ) : meta.description ? (
                        <FormDescription>{meta.description}</FormDescription>
                      ) : null}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={(event) => field.onChange(event.target.checked)}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      name={field.name}
                      className="size-4 accent-primary"
                    />
                  </FormControl>
                  <FormLabel className="font-normal">Active (agents can buy it)</FormLabel>
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={pending}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2Icon className="animate-spin" />}
                {props.mode === "create" ? "Create package" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
