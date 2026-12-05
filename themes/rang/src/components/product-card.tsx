"use client";

import { Eye } from "lucide-react";
import Link from "next/link";
import { storePaths, type ProductCardVM } from "@markaz/storefront-data";
import { srcSetOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Badge } from "./badge";
import { FavouriteButton } from "./favourite-button";
import { Picture } from "./picture";
import { Price } from "./price";
import { Stars } from "./stars";
import { useRang } from "./store-context";

/*
 * The card: a rounded picture with its badges and heart, then name, price and rating, left aligned. With a pointer, hover or keyboard focus crossfades to
 * the second picture and a "Quick view" bar slides up across the picture's foot. On touch the picture is a link and quick view is a round button in the
 * corner, always there.
 */
export function ProductCard({ product, eager = false, sizes }: { product: ProductCardVM; eager?: boolean; sizes?: string }) {
  const { openQuickView } = useRang();
  const href = storePaths.product(product.slug);
  const second = product.hoverImage ?? null;
  const soldOut = product.availability === "out_of_stock";
  const quickName = "Quick view: " + product.title;

  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-3">
      <div className="relative overflow-hidden rounded-soft">
        <Link href={href} aria-label={product.title} tabIndex={-1} className="relative block">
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
              height={1067}
              className="absolute inset-0 size-full rounded-soft object-cover opacity-0 transition-opacity duration-(--duration-slow) ease-out-soft [@media(hover:hover)]:group-hover:opacity-100"
            />
          ) : null}
        </Link>

        <div className="pointer-events-none absolute start-2 top-2 flex flex-col items-start gap-1">
          {soldOut ? <Badge tone="soldOut">Sold out</Badge> : null}
          {!soldOut && product.discountPercent > 0 ? <Badge tone="sale">-{product.discountPercent}%</Badge> : null}
          {!soldOut && product.stock.status === "low_stock" ? <Badge tone="low">
              <span className="md:hidden">Few left</span>
              <span className="max-md:hidden">Only a few left</span>
            </Badge> : null}
          {product.previewLabel ? <Badge>{product.previewLabel}</Badge> : null}
        </div>
        <FavouriteButton product={product} className="absolute end-0.5 top-0.5" />

        <button
          type="button"
          aria-label={quickName}
          aria-haspopup="dialog"
          onClick={() => openQuickView(product)}
          className="absolute inset-x-2 bottom-2 hidden min-h-11 translate-y-3 items-center justify-center gap-2 rounded-full bg-foreground text-button text-background opacity-0 transition-[opacity,transform] duration-(--duration-fast) ease-out-soft group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:hover)]:flex"
        >
          <Eye aria-hidden className="size-4" />
          Quick view
        </button>
        <button type="button" aria-label={quickName} aria-haspopup="dialog" onClick={() => openQuickView(product)} className="absolute end-0.5 bottom-0.5 inline-flex size-11 items-center justify-center [@media(hover:hover)]:hidden">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-background/95 text-foreground shadow-md">
            <Eye aria-hidden className="size-4" />
          </span>
        </button>
      </div>

      {/* The whole text block is the link's target: a name alone is too short to tap. */}
      <div className="relative flex min-h-tap flex-col gap-1">
        <h3 className="font-sans text-small font-medium xl:text-body">
          <Link href={href} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
            <span dir="auto" className="line-clamp-2 r-align-page">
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

/** The fixed grid for recommendations: 2 on a phone, 4 from tablet up. */
export function ProductRow({ products, className }: { products: ProductCardVM[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-2 gap-y-8 md:grid-cols-4 md:gap-x-4 lg:gap-x-5 xl:gap-x-6", className)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

/** A home row, Impulse style: five across on a wide screen, sideways with a peek below it. */
export function ProductStrip({ products, label, hideOnWide = [] }: { products: ProductCardVM[]; label: string; /** Products a wide screen already shows above (the hero chips). */ hideOnWide?: string[] }) {
  return (
    <ul aria-label={label} tabIndex={0} className="r-strip scroll-px-4 gap-4 rounded-soft max-md:-mx-4 max-md:px-4 lg:gap-5 xl:gap-6">
      {products.map((product) => (
        <li key={product.id} className={cn("w-[43%] shrink-0 snap-start md:w-[calc((100%-2rem)/3.2)] lg:w-[calc((100%-5rem)/5)] xl:w-[calc((100%-6rem)/5)]", hideOnWide.includes(product.id) && "lg:hidden")}>
          <ProductCard product={product} sizes="(min-width: 1024px) 20vw, (min-width: 768px) 30vw, 45vw" />
        </li>
      ))}
    </ul>
  );
}
