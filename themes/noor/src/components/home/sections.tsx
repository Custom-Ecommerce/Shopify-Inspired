"use client";

import Link from "next/link";
import { useState } from "react";
import { aboutOf, storePaths, useCart, whatsappHref, type CategoryVM, type ProductCardVM, type StoreVM } from "@markaz/storefront-data";
import { srcSetOf, smallOf } from "../../lib/assets";
import { cn } from "../../lib/cn";
import type { Picture as PictureVM } from "../../lib/pictures";
import { Button } from "../../ui/button";
import { countOf, Panel } from "../panel";
import { Picture } from "../picture";
import { Price } from "../price";
import { SocialLinks } from "../social";
import { useNoor } from "../store-context";

/* The home page's own sections (docs/themes/noor/HOME_SECTIONS_DATA_MAP.md). Each is fed by stored data only and draws nothing without it. */

/** The house, in its own words: the seller's About text (else the description), large and centred. */
export function Statement({ store, about }: { store: StoreVM; about?: { label: string; href: string } }) {
  const words = aboutOf(store);
  if (!words) return null;
  return (
    <section aria-label={words.title} className="n-wrap n-section flex flex-col items-center text-center">
      {/* A seller's own heading is shown; the default "About <name>" names the section for screen readers only. */}
      {store.about?.title ? (
        <h2 dir="auto" className="pb-4 text-small font-semibold">
          {words.title}
        </h2>
      ) : null}
      <p dir="auto" className="line-clamp-6 max-w-3xl font-heading text-statement text-balance whitespace-pre-line">
        {words.text}
      </p>
      {about ? (
        <Link href={about.href} className="mt-4 inline-flex min-h-11 items-center text-small n-link">
          <span dir="auto">{about.label}</span>
        </Link>
      ) : null}
    </section>
  );
}

/** Eight squares of the newest pictured products (four when there are fewer than eight): each opens its product; the name shows on hover or focus. */
export function Mosaic({ products }: { products: ProductCardVM[] }) {
  if (products.length < 4) return null;
  const shown = products.slice(0, products.length >= 8 ? 8 : 4);
  return (
    <section aria-label="The edit" className="n-wrap n-section">
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-3">
        {shown.map((product, index) => (
          // A phone shows six of the eight, so the mosaic stays three rows.
          <li key={product.id} className={cn("min-w-0", index >= 6 && "max-md:hidden")}>
            <Link href={storePaths.product(product.slug)} aria-label={product.title} className="group relative block aspect-square overflow-hidden bg-media">
              {product.image ? <img src={product.image.url} srcSet={srcSetOf(product.image.url)} sizes="(min-width: 768px) 25vw, 50vw" alt="" width={800} height={800} loading="lazy" className="size-full object-cover transition-transform duration-(--duration-picture) ease-out-soft group-hover:scale-[1.03]" /> : null}
              <span aria-hidden className="absolute inset-x-0 bottom-0 flex h-2/3 items-end justify-center p-3 text-center text-small text-on-media opacity-0 n-scrim-bottom transition-opacity duration-(--duration-base) group-focus-visible:opacity-100 group-hover:opacity-100">
                <span dir="auto" className="line-clamp-1">
                  {product.title}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Up to four collections as tall panels, edge to edge. */
export function CollectionPanels({ categories }: { categories: CategoryVM[] }) {
  if (categories.length < 2) return null;
  const shown = categories.slice(0, 4);
  return (
    <section aria-label="Collections" className="n-section">
      <ul className={cn("grid grid-cols-1 md:grid-cols-2", shown.length === 4 && "lg:grid-cols-4", shown.length === 3 && "lg:grid-cols-3")}>
        {shown.map((category) => (
          <li key={category.id} className="min-w-0">
            <Panel href={category.href} image={category.image} title={category.name} ratio={shown.length >= 3 ? "aspect-[4/5] lg:aspect-[3/5]" : "aspect-[4/5]"} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw" className="h-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The category with most products that has a picture: half picture, half words on the dark band. */
export const spotlightOf = (categories: CategoryVM[]): CategoryVM | null => [...categories].filter((category) => category.image).sort((a, b) => b.productCount - a.productCount)[0] ?? null;

export function Spotlight({ category, inset }: { category: CategoryVM; inset: PictureVM | null }) {
  if (!category.image) return null;
  return (
    <section aria-label={category.name} className="n-section">
      <div className="grid lg:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden bg-media md:aspect-[3/2] lg:aspect-auto lg:min-h-[40rem]">
          <img src={category.image.url} srcSet={srcSetOf(category.image.url)} sizes="(min-width: 1024px) 50vw, 100vw" alt="" width={800} height={1000} loading="lazy" className="absolute inset-0 size-full object-cover n-focus-top" />
        </div>
        <div data-inverse className="flex flex-col items-center justify-center gap-5 px-8 py-16 text-center n-inverse lg:px-20">
          {inset ? <img src={smallOf(inset.url)} alt="" width={400} height={500} loading="lazy" className="mb-3 aspect-[4/5] w-40 object-cover md:w-52" /> : null}
          <h2 dir="auto" className="text-h2 break-words">
            {category.name}
          </h2>
          <p className="text-small text-inverse-muted">{countOf(category.productCount)}</p>
          {category.description ? (
            <p dir="auto" className="max-w-md text-small text-inverse-muted">
              {category.description}
            </p>
          ) : null}
          <Link href={category.href} className="inline-flex min-h-11 items-center text-small n-link">
            Discover the collection
          </Link>
        </div>
      </div>
    </section>
  );
}

/** One category as a set: its picture, large, and up to three of its products listed beside it. Prestige's "shop the look", without invented points. */
export function ShopTheSet({ category, picture, products }: { category: CategoryVM; picture: PictureVM; products: ProductCardVM[] }) {
  const { add } = useCart();
  const { toast, openCart } = useNoor();
  const [done, setDone] = useState<string | null>(null);
  // One name once: a shelf may hold several things under one name.
  const shown = products.filter((product, index) => products.findIndex((other) => other.title === product.title) === index).slice(0, 3);
  if (shown.length < 2) return null;
  return (
    <section aria-label={"Shop the set: " + category.name} className="n-wrap n-section">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
        <Picture image={picture} label={category.name} ratio="aspect-[4/5] lg:aspect-square" sizes="(min-width: 1024px) 60vw, 100vw" />
        <div className="flex min-w-0 flex-col">
          <h2 className="text-h2">Shop the set</h2>
          <p dir="auto" className="pt-1 text-small text-muted-foreground">
            {category.name}
          </p>
          <ul className="mt-6 border-t border-border">
            {shown.map((product) => (
              <li key={product.id} className="flex items-center gap-4 border-b border-border py-4">
                <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} sizes="80px" className="w-20 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <Link href={storePaths.product(product.slug)} dir="auto" className="line-clamp-2 text-small hover:underline">
                    {product.title}
                  </Link>
                  <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} size="small" />
                  {product.canQuickAdd ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!add(product)) return;
                        setDone(product.id);
                        toast({ message: product.title + " added to cart", actionLabel: "View cart", onAction: openCart });
                      }}
                      aria-label={"Add to cart: " + product.title}
                      className="min-h-11 text-small n-link active:opacity-60"
                    >
                      {done === product.id ? "Added" : "Add to cart"}
                    </button>
                  ) : (
                    <Link href={storePaths.product(product.slug)} aria-label={"View: " + product.title} className="inline-flex min-h-11 items-center text-small n-link">
                      {product.availability === "out_of_stock" ? "Sold out" : "Choose options"}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Link href={category.href} className="mt-4 inline-flex min-h-11 items-center self-start text-small n-link">
            View the collection
          </Link>
        </div>
      </div>
    </section>
  );
}

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/**
 * "Visit or write": the contact fields the store filled in, on a card that overlaps one of the store's pictures. The picture takes at most three fifths of
 * the width, so a seller's photo is never stretched. There is no opening-hours field, so none is shown.
 */
export function VisitCard({ store, picture }: { store: StoreVM | null; picture: PictureVM | null }) {
  const contact = store?.contact;
  if (!store || !contact || !(contact.address || contact.phone || contact.whatsapp || contact.email)) return null;
  const place = [contact.address, contact.city].filter(Boolean).join(", ");
  const row = "inline-flex min-h-11 items-center text-small underline-offset-4 hover:underline";
  return (
    <section aria-labelledby="noor-visit" className="n-section">
      <div className={cn("flex flex-col items-center", picture && "lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center")}>
        {picture ? (
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-media md:aspect-[4/3] lg:aspect-[5/4]">
            <img src={picture.url} srcSet={srcSetOf(picture.url)} sizes="(min-width: 1024px) 60vw, 100vw" alt="" width={800} height={640} loading="lazy" className="absolute inset-0 size-full object-cover" />
          </div>
        ) : null}
        <div className={cn("relative flex w-full max-w-md flex-col items-center gap-3 bg-background px-6 py-10 text-center text-foreground", picture && "-mt-12 w-[calc(100%-2.5rem)] border border-border lg:mt-0 lg:-ms-16 lg:w-full")}>
          <h2 id="noor-visit" className="text-h3">
            {contact.address ? "Visit or write to us" : "Write to us"}
          </h2>
          {place ? (
            <address dir="auto" className="not-italic text-small text-muted-foreground">
              {place}
            </address>
          ) : null}
          <ul className="flex flex-col items-center">
            {contact.phone ? (
              <li>
                <a href={"tel:" + contact.phone.replace(/\s/g, "")} className={row}>
                  <span dir="ltr">{contact.phone}</span>
                </a>
              </li>
            ) : null}
            {contact.email ? (
              <li>
                <a href={"mailto:" + contact.email} className={cn(row, "break-all")}>
                  {contact.email}
                </a>
              </li>
            ) : null}
            {contact.address ? (
              <li>
                <a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(place)} {...external} className={row}>
                  Open in Maps
                </a>
              </li>
            ) : null}
          </ul>
          {store.openingHours ? (
            <p dir="auto" className="text-small text-muted-foreground">
              Opening hours: {store.openingHours}
            </p>
          ) : null}
          {contact.whatsapp ? (
            <Button asChild variant="outline">
              <a href={whatsappHref(contact.whatsapp)} {...external}>
                Message on WhatsApp
              </a>
            </Button>
          ) : null}
          <SocialLinks social={store.social} className="ms-0 justify-center" />
        </div>
      </div>
    </section>
  );
}
