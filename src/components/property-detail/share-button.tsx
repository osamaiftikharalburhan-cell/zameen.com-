"use client";

import {
  CopyIcon,
  ExternalLinkIcon,
  MessageCircleIcon,
  Share2Icon,
  SmartphoneIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const subscribeNoop = () => () => undefined;

function openPopup(url: string) {
  window.open(url, "_blank", "noopener,noreferrer,width=640,height=560");
}

export function ShareButton({ url, title }: { url: string; title: string }) {
  // false on the server, real value after hydration — avoids a hydration mismatch.
  const canNativeShare = useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator.share === "function",
    () => false,
  );

  const text = `${title} — ${url}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn't copy the link. Please copy it from the address bar.");
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, url });
    } catch {
      // User cancelled the share sheet — nothing to do.
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Share2Icon />
          Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => void copyLink()}>
          <CopyIcon />
          Copy link
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => openPopup(`https://wa.me/?text=${encodeURIComponent(text)}`)}
        >
          <MessageCircleIcon />
          WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            openPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)
          }
        >
          <ExternalLinkIcon />
          Facebook
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            openPopup(
              `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
            )
          }
        >
          <ExternalLinkIcon />X (Twitter)
        </DropdownMenuItem>
        {canNativeShare && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void nativeShare()}>
              <SmartphoneIcon />
              More options…
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
