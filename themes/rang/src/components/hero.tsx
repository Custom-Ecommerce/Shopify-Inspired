"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HERO_PHONE_MEDIA, heroPicturesOf, heroWordsOf, storePaths, type HeroWords, type ProductCardVM } from "@markaz/storefront-data";
import { smallOf } from "../lib/assets";
import { Picture } from "./picture";
import { Price } from "./price";
import { useRang } from "./store-context";

/** Motion only when the shopper has not asked for less of it and is not saving data. False on the server and in the first render. */
function useMayPlay(): boolean {
  const [may, setMay] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const update = () => setMay(!query.matches && !saving);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return may;
}

/** The host's hero film (only the Theme Lab gives one): muted, looping, paused when off screen, with a button to stop it. The poster is drawn by the server. */
function HeroVideo({ media }: { media: { videoUrl: string; posterUrl: string } }) {
  const may = useMayPlay();
  const video = useRef<HTMLVideoElement>(null);
  const [stopped, setStopped] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const element = video.current;
    if (!element || !may) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.15 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [may]);

  useEffect(() => {
    const element = video.current;
    if (!element || !may) return;
    element.muted = true;
    if (visible && !stopped)
      element.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") setStopped(true);
      });
    else element.pause();
  }, [may, visible, stopped]);

  return (
    <>
      <img src={media.posterUrl} alt="" fetchPriority="high" width={1280} height={720} className="absolute inset-0 size-full object-cover" />
      {may ? (
        <>
          <video ref={video} src={media.videoUrl} poster={media.posterUrl} muted loop playsInline preload="auto" aria-hidden width={1280} height={720} className="absolute inset-0 size-full object-cover animate-fade" />
          <button type="button" onClick={() => setStopped((value) => !value)} aria-label={stopped ? "Play the background video" : "Pause the background video"} className="absolute end-3 bottom-3 z-(--z-raised) inline-flex size-11 items-center justify-center rounded-full bg-media-scrim text-on-media lg:top-[calc(var(--header-h)+0.75rem)] lg:bottom-auto">
            {stopped ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          </button>
        </>
      ) : null}
    </>
  );
}

/** Up to three of the newest pictured products, as small cards in the hero's corner (wide screens). We have no hotspot positions, so none are invented. */
function HeroChips({ products }: { products: ProductCardVM[] }) {
  if (products.length < 3) return null;
  return (
    <ul aria-label="New in" className="hidden w-72 shrink-0 flex-col gap-2 lg:flex">
      {products.slice(0, 3).map((product) => (
        <li key={product.id}>
          <Link href={storePaths.product(product.slug)} className="flex items-center gap-3 rounded-soft bg-background p-2 text-foreground shadow-md transition-transform duration-(--duration-fast) hover:-translate-y-0.5">
            <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} sizes="56px" className="w-14 shrink-0" eager />
            <span className="flex min-w-0 flex-col">
              <span dir="auto" className="truncate text-small font-semibold">
                {product.title}
              </span>
              <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} size="small" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A store with no picture: its words on a solid block, with the theme's other blocks stacked beside it (under it on a phone). Nothing borrowed. */
function ColourHero({ words }: { words: HeroWords }) {
  return (
    <section aria-label="Featured" data-hero="colour" className="r-wrap pt-3 lg:pt-5">
      <div className="grid gap-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] lg:gap-4">
        <div data-block="3" className="flex min-h-[20rem] flex-col items-start justify-end gap-3 rounded-panel px-5 py-8 r-block-3 md:min-h-[24rem] md:px-10 md:py-12 lg:min-h-[30rem]">
          <h1 dir="auto" className="max-w-3xl text-display text-balance break-words">
            {words.title}
          </h1>
          {words.subtitle ? (
            <p dir="auto" className="max-w-md text-body break-words">
              {words.subtitle}
            </p>
          ) : null}
          {words.button ? (
            <Link href={words.button.href} className="mt-1 inline-flex min-h-control min-w-36 items-center justify-center rounded-full bg-block-3-foreground px-7 text-button text-block-3 transition-opacity duration-(--duration-fast) hover:opacity-90">
              {words.button.label}
            </Link>
          ) : null}
        </div>
        <div aria-hidden className="grid h-14 grid-cols-3 gap-2 md:h-20 lg:h-auto lg:grid-cols-1 lg:grid-rows-3 lg:gap-4">
          <span className="rounded-panel r-block-1" />
          <span className="rounded-panel r-block-2" />
          <span className="rounded-panel r-block-4" />
        </div>
      </div>
    </section>
  );
}

/*
 * The hero: a full-bleed picture or clip with the store's words on a solid block, never on a shade. Wide screens put the block over the picture's lower
 * corner; a phone puts it under the picture. A store's own picture always wins over our clip. data-rang-hero lets the header sit clear over it.
 */
export function Hero({ chips }: { chips: ProductCardVM[] }) {
  const { store, products } = useRang();
  if (!store) return null;
  // S11-B9d1: the seller's picture, with their own phone picture when they gave one.
  const pictures = heroPicturesOf(store);
  const image = pictures.wide;
  const words = heroWordsOf(store, products.length > 0);
  const media = image ? null : (store.heroMedia ?? null);
  // No data-rang-hero here: the header stays solid over a colour block.
  if (!image && !media) return <ColourHero words={words} />;
  return (
    <section data-rang-hero aria-label="Featured" className="relative">
      <div className="relative h-[62svh] max-h-[34rem] min-h-[24rem] overflow-hidden bg-media md:h-[34rem] lg:h-[clamp(36rem,86svh,48rem)] lg:max-h-none">
        {image ? (
          <picture>
            {pictures.phone ? <source media={HERO_PHONE_MEDIA} srcSet={pictures.phone} /> : null}
            <img src={image} alt="" fetchPriority="high" width={1600} height={900} className="absolute inset-0 size-full object-cover" />
          </picture>
        ) : media ? (
          <HeroVideo media={media} />
        ) : null}
        {/* A shade at the very top only, for the clear header's words. */}
        <span aria-hidden className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-media-scrim to-transparent" />
      </div>
      <div className="lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-0">
        <div className="lg:r-wrap lg:flex lg:items-end lg:justify-between lg:gap-8 lg:pb-8">
          <div data-block="3" className="flex flex-col items-start gap-3 px-4 py-7 r-block-3 animate-rise md:px-6 lg:pointer-events-auto lg:max-w-xl lg:rounded-panel lg:p-8">
            <h1 dir="auto" className="text-display text-balance break-words">
              {words.title}
            </h1>
            {words.subtitle ? (
              <p dir="auto" className="max-w-md text-body">
                {words.subtitle}
              </p>
            ) : null}
            {words.button ? (
              <Link href={words.button.href} className="mt-1 inline-flex min-h-control min-w-36 items-center justify-center rounded-full bg-block-3-foreground px-7 text-button text-block-3 transition-opacity duration-(--duration-fast) hover:opacity-90">
                {words.button.label}
              </Link>
            ) : null}
          </div>
          <div className="lg:pointer-events-auto">
            <HeroChips products={chips} />
          </div>
        </div>
      </div>
    </section>
  );
}
