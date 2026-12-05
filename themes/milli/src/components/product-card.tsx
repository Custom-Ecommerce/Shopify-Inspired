"use client";

import { ArrowLeft, ArrowRight, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { storePaths, useCart, type ProductCardVM } from "@markaz/storefront-data";
import { srcSetOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Badge } from "./badge";
import { FavouriteButton } from "./favourite-button";
import { Picture } from "./picture";
import { Price } from "./price";
import { Stars } from "./stars";
import { useMilli } from "./store-context";

const arrow = "pointer-events-auto absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center opacity-0 transition-opacity duration-(--duration-base) group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:hover)]:inline-flex";

/*
 * The card: picture, badges (top start), heart (top end), quick add, then name, price and rating, always in that order. With a pointer, hover or keyboard
 * focus lifts the card, crossfades to the second picture, shows arrows and a full-width quick add. On touch the picture is a link and quick add is a round
 * button under the thumb.
 */
export function ProductCard({ product, eager = false, sizes }: { product: ProductCardVM; eager?: boolean; sizes?: string }) {
  const { add } = useCart();
  const { openCart, openQuickView } = useMilli();
  const [flipped, setFlipped] = useState(false);
  const href = storePaths.product(product.slug);
  const second = product.hoverImage ?? null;
  const soldOut = product.availability === "out_of_stock";
  const direct = product.canQuickAdd && product.previewLabel === null;
  const quickLabel = direct ? "Add to cart" : "Choose options";

  const quickAdd = () => {
    if (direct) {
      add(product);
      openCart();
    } else {
      openQuickView(product);
    }
  };

  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-3">
      <div className="relative transition-[box-shadow,transform] duration-(--duration-base) ease-out-soft [@media(hover:hover)]:group-hover:-translate-y-0.5 [@media(hover:hover)]:group-hover:shadow-md">
        <Link href={href} aria-label={product.title} tabIndex={-1} className="relative block overflow-hidden">
          <Picture image={product.image} label={product.title} eager={eager} sizes={sizes} imgClassName={soldOut ? "opacity-75" : undefined} />
          {second ? (
            <img
              src={second.url}
              srcSet={srcSetOf(second.url)}
              sizes={sizes ?? "(min-width: 1024px) 25vw, 50vw"}
              alt=""
              aria-hidden
              loading="lazy"
              width={800}
              height={1000}
              className={cn("absolute inset-0 size-full object-cover opacity-0 transition-[opacity,transform] duration-(--duration-slow) ease-out-soft", flipped ? "opacity-100" : "[@media(hover:hover)]:group-hover:scale-[1.03] [@media(hover:hover)]:group-hover:opacity-100")}
            />
          ) : null}
        </Link>

        <div className="pointer-events-none absolute start-2 top-2 flex flex-col items-start gap-1">
          {soldOut ? <Badge tone="soldOut">Sold out</Badge> : null}
          {!soldOut && product.discountPercent > 0 ? <Badge tone="sale">-{product.discountPercent}%</Badge> : null}
          {!soldOut && product.stock.status === "low_stock" ? <Badge tone="low">Low stock</Badge> : null}
          {product.previewLabel ? <Badge>{product.previewLabel}</Badge> : null}
        </div>
        <FavouriteButton product={product} className="absolute end-0.5 top-0.5" />

        <div className="pointer-events-none absolute inset-0">
          {second ? (
            <>
              <button type="button" aria-label={"Previous picture of " + product.title} aria-pressed={flipped} onClick={() => setFlipped((value) => !value)} className={cn(arrow, "start-1")}>
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm">
                  <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
                </span>
              </button>
              <button type="button" aria-label={"Next picture of " + product.title} aria-pressed={flipped} onClick={() => setFlipped((value) => !value)} className={cn(arrow, "end-1")}>
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm">
                  <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
                </span>
              </button>
            </>
          ) : null}
          {!soldOut ? (
            <>
              {/* Pointer devices: a full-width bar that rises with the hover. */}
              <button
                type="button"
                aria-label={quickLabel + ": " + product.title}
                onClick={quickAdd}
                className="pointer-events-auto absolute inset-x-2 bottom-2 hidden min-h-11 translate-y-2 items-center justify-center gap-2 rounded-soft bg-background/95 text-button text-foreground opacity-0 shadow-md transition-[opacity,transform] duration-(--duration-base) ease-out-soft group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 hover:bg-background [@media(hover:hover)]:flex"
              >
                <ShoppingBag aria-hidden className="size-4" />
                {quickLabel}
              </button>
              {/* Touch: a round button in the corner. */}
              <button type="button" aria-label={quickLabel + ": " + product.title} onClick={quickAdd} className="pointer-events-auto absolute end-0.5 bottom-0.5 inline-flex size-11 items-center justify-center [@media(hover:hover)]:hidden">
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-background/95 text-foreground shadow-md">
                  <Plus aria-hidden className="size-5" />
                </span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* The whole text block is the link's target: a name alone is too short to tap. */}
      <div className="relative flex min-h-11 flex-col gap-1">
        <h3 className="font-sans text-small font-medium">
          <Link href={href} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
            <span dir="auto" className="line-clamp-2">
              {product.title}
            </span>
          </Link>
        </h3>
        <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} />
        {product.rating && product.rating.count > 0 ? (
          <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
            <Stars value={product.rating.average} />
            <span>({product.rating.count})</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}

/** The fixed grids: 2 on a phone, 4 on tablet and desktop. */
export function ProductRow({ products, className }: { products: ProductCardVM[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 lg:gap-x-5", className)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
