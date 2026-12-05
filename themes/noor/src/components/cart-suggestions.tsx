"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { recommendFor, storePaths, useCart } from "@markaz/storefront-data";
import { smallOf } from "../lib/assets";
import { Picture } from "./picture";
import { Price } from "./price";
import { useNoor } from "./store-context";

/**
 * "Pairs well with": one other thing at a time, with arrows, the ones that can be added in one tap first. A product with options is opened on its own page
 * (one dialog at a time). `exclude` keeps the product being looked at out of its own list.
 */
export function CartSuggestions({ onNavigate, exclude }: { onNavigate?: () => void; exclude?: { id: string; categories?: { id: string; slug: string; name: string }[] } }) {
  const { products, toast, openCart } = useNoor();
  const { lines, add } = useCart();
  const [at, setAt] = useState(0);
  const inCart = new Set(lines.map((line) => line.productId));
  const open = products.filter((product) => !inCart.has(product.id) && product.id !== exclude?.id && product.availability !== "out_of_stock" && product.previewLabel === null);
  const picks = recommendFor([...open].sort((a, b) => Number(b.canQuickAdd) - Number(a.canQuickAdd)), exclude ?? null, 4);
  if (picks.length === 0) return null;
  const index = at % picks.length;
  const product = picks[index]!;
  const arrow = "inline-flex size-11 items-center justify-center hover:bg-accent";
  return (
    <section aria-label="Pairs well with" className="border-t border-border pt-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-sans text-small font-semibold">Pairs well with</h2>
        {picks.length > 1 ? (
          <div className="flex">
            <button type="button" aria-label="Previous suggestion" onClick={() => setAt((index - 1 + picks.length) % picks.length)} className={arrow}>
              <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
            </button>
            <button type="button" aria-label="Next suggestion" onClick={() => setAt((index + 1) % picks.length)} className={arrow}>
              <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
            </button>
          </div>
        ) : null}
      </div>
      <div key={product.id} className="flex items-center gap-4 py-2 animate-fade">
        <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} className="w-18 shrink-0" sizes="72px" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
          <Link href={storePaths.product(product.slug)} onClick={onNavigate} dir="auto" className="line-clamp-2 text-small hover:underline">
            {product.title}
          </Link>
          <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} size="small" />
          {product.canQuickAdd ? (
            <button
              type="button"
              onClick={() => {
                // Inside the drawer the new line is the feedback; on the product page a toast says so.
                if (add(product) && !onNavigate) toast({ message: product.title + " added to cart", actionLabel: "View cart", onAction: openCart });
              }}
              aria-label={"Add to cart: " + product.title}
              className="min-h-11 text-small n-link active:opacity-60"
            >
              Add to cart
            </button>
          ) : (
            <Link href={storePaths.product(product.slug)} onClick={onNavigate} aria-label={"Choose options: " + product.title} className="inline-flex min-h-11 items-center text-small n-link">
              Choose options
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
