"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { canFavourite, storePaths } from "@markaz/storefront-data";
import { useFavourites } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";
import { useMilli } from "./store-context";

/**
 * The one heart: on a card (round, over the picture) and beside the buy button (with words). It answers at once: the heart fills and pops, and a toast
 * offers the next step (see the list, or undo).
 */
export function FavouriteButton({ product, label = false, className }: { product: { id: string; title: string; previewLabel: string | null }; label?: boolean; className?: string }) {
  const favourites = useFavourites();
  const { toast } = useMilli();
  const router = useRouter();
  const [popped, setPopped] = useState(false);
  const saved = favourites.isFavourite(product.id);
  if (!canFavourite(product.previewLabel)) return null;

  const toggle = () => {
    if (saved) {
      favourites.remove(product.id);
      toast({ message: "Removed from favourites", actionLabel: "Undo", onAction: () => favourites.add(product.id) });
      return;
    }
    if (!favourites.add(product.id)) return toast({ message: "Your favourites list is full" });
    setPopped(true);
    toast({ message: "Saved to favourites", actionLabel: "View", onAction: () => router.push(storePaths.favourites) });
  };

  const heart = <Heart aria-hidden onAnimationEnd={() => setPopped(false)} className={cn("size-5 transition-colors duration-(--duration-fast)", saved && "fill-current text-sale", popped && "animate-pop")} />;

  if (label) {
    return (
      <button type="button" aria-pressed={saved} onClick={toggle} className={cn("inline-flex min-h-11 items-center gap-2 self-start text-small font-bold underline-offset-4 hover:underline", className)}>
        {heart}
        {saved ? "Saved to favourites" : "Save to favourites"}
      </button>
    );
  }
  return (
    <button type="button" aria-pressed={saved} aria-label={(saved ? "Remove from favourites: " : "Save to favourites: ") + product.title} onClick={toggle} className={cn("inline-flex size-11 items-center justify-center rounded-full", className)}>
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm">{heart}</span>
    </button>
  );
}
