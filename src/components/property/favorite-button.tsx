"use client";

import { HeartIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useFavorites } from "@/components/favorites/favorites-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  propertyId: string;
  propertyTitle: string;
  /** "icon" = round heart on cards; "button" = outlined button with a label. */
  variant?: "icon" | "button";
  className?: string;
};

/** Heart toggle with optimistic UI. Logged-out users are sent to login and back. */
export function FavoriteButton({
  propertyId,
  propertyTitle,
  variant = "icon",
  className,
}: FavoriteButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoggedIn, isFavorite, toggle } = useFavorites();
  const favorited = isFavorite(propertyId);

  function handleClick(event: React.MouseEvent) {
    // Cards wrap everything in a link; don't navigate when tapping the heart.
    event.preventDefault();
    event.stopPropagation();

    if (!isLoggedIn) {
      toast.info("Log in to save properties to your favorites.");
      const callbackUrl = `${pathname}${window.location.search}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }
    void toggle(propertyId);
  }

  const label = favorited
    ? `Remove ${propertyTitle} from favorites`
    : `Save ${propertyTitle} to favorites`;
  const heart = (
    <HeartIcon
      className={cn("size-[18px] transition-colors", favorited && "fill-red-500 text-red-500")}
    />
  );

  if (variant === "button") {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-pressed={favorited}
        aria-label={label}
        onClick={handleClick}
        className={className}
      >
        {heart}
        {favorited ? "Saved" : "Save"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={favorited}
      aria-label={label}
      title={favorited ? "Remove from favorites" : "Save to favorites"}
      onClick={handleClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm backdrop-blur transition",
        "hover:scale-105 hover:bg-white focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:scale-95",
        className,
      )}
    >
      {heart}
    </button>
  );
}
