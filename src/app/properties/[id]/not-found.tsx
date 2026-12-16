import { SearchXIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function PropertyNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <SearchXIcon className="size-7" />
      </span>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Property not found</h1>
        <p className="text-muted-foreground">
          This listing may have been sold, removed, or is still waiting for approval.
        </p>
      </div>
      <Button asChild>
        <Link href="/properties">Browse all properties</Link>
      </Button>
    </div>
  );
}
