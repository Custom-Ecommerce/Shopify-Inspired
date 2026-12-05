"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { storePaths, type ProductCardVM } from "@markaz/storefront-data";
import { srcSetOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Badge } from "./badge";
import { FavouriteButton } from "./favourite-button";
import { Picture } from "./picture";
import { Price } from "./price";
import { Stars } from "./stars";
import { useNoor } from "./store-context";

/*
 * The card: a 4:5 picture, then the name and price centred under it. A pointer or keyboard focus cross-fades to the second picture. "+" in the picture's
 * corner opens the quick view (options and add to cart without leaving the page); the heart sits in the other corner.
 */
export function ProductCard({ product, eager = false, sizes }: { product: ProductCardVM; eager?: boolean; sizes?: string }) {
  const { openQuickView } = useNoor();
  const href = storePaths.product(product.slug);
  const second = product.hoverImage ?? null;
  const soldOut = product.availability === "out_of_stock";

  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-5">
      <div className="relative">
        <Link href={href} aria-label={product.title} tabIndex={-1} className="relative block overflow-hidden">
          <Picture image={product.image} label={product.title} eager={eager} sizes={sizes} imgClassName={soldOut ? "opacity-70" : undefined} />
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
              className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-(--duration-slow) ease-out [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
            />
          ) : null}
        </Link>
        <div className="pointer-events-none absolute start-2 top-2 flex flex-col items-start gap-1">
          {soldOut ? <Badge tone="soldOut">Sold out</Badge> : null}
          {!soldOut && product.compareAt ? <Badge tone="sale">Sale</Badge> : null}
          {product.previewLabel ? <Badge>{product.previewLabel}</Badge> : null}
        </div>
        <FavouriteButton product={product} className="absolute end-0 top-0" />
        <button type="button" aria-label={"Quick view: " + product.title} aria-haspopup="dialog" onClick={() => openQuickView(product)} className="absolute end-0 bottom-0 inline-flex size-11 items-center justify-center md:end-1 md:bottom-1">
          <span className="inline-flex size-8 items-center justify-center bg-background text-foreground transition-colors duration-(--duration-base) group-active:opacity-80 hover:bg-foreground hover:text-background">
            <Plus aria-hidden className="size-4" />
          </span>
        </button>
      </div>

      {/* The whole text block is the link's target: a name alone is too short to tap. */}
      <div className="relative flex min-h-tap flex-col items-center gap-1 px-1 text-center">
        <h3 className="font-sans text-small font-medium xl:text-body">
          <Link href={href} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
            <span dir="auto" className="line-clamp-2">
              {product.title}
            </span>
          </Link>
        </h3>
        <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} className="justify-center" />
        {!soldOut && product.stock.status === "low_stock" ? <p className="text-caption text-warning">{product.stock.label}</p> : null}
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

/** The fixed grid for recommendations: 2 on a phone, 4 from tablet up. */
export function ProductRow({ products, className }: { products: ProductCardVM[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-2 gap-y-8 md:grid-cols-4 xl:gap-x-3", className)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

/** A home row: four across on a wide screen, sideways with a peek below it, and arrows when there is more than one screenful. */
export function ProductStrip({ products, label }: { products: ProductCardVM[]; label: string }) {
  const strip = useRef<HTMLUListElement>(null);
  const move = (by: 1 | -1) => {
    const element = strip.current;
    if (!element) return;
    const direction = getComputedStyle(element).direction === "rtl" ? -1 : 1;
    element.scrollBy({ left: by * direction * element.clientWidth * 0.9, behavior: "smooth" });
  };
  const arrow = "inline-flex size-11 items-center justify-center border border-border hover:border-foreground";
  return (
    <div>
      <ul ref={strip} aria-label={label} tabIndex={0} className="n-strip scroll-px-5 gap-2 max-md:-mx-5 max-md:px-5 xl:gap-3">
        {products.map((product) => (
          <li key={product.id} className="w-[62%] shrink-0 snap-start md:w-[calc((100%-1rem)/3.2)] lg:w-[calc((100%-1.5rem)/4)] xl:w-[calc((100%-2.25rem)/4)]">
            <ProductCard product={product} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 30vw, 62vw" />
          </li>
        ))}
      </ul>
      {products.length > 1 ? (
        <div className={cn("flex justify-center gap-2 pt-6", products.length <= 4 && "lg:hidden")}>
          <button type="button" aria-label={"Earlier in " + label} onClick={() => move(-1)} className={arrow}>
            <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
          </button>
          <button type="button" aria-label={"Later in " + label} onClick={() => move(1)} className={arrow}>
            <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
