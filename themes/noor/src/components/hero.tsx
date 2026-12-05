"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HERO_PHONE_MEDIA, heroPicturesOf, heroWordsOf, type HeroWords } from "@markaz/storefront-data";
import { useNoor } from "./store-context";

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

/** The default hero clip's playing state: paused off screen and by the button; stopped for good when the browser refuses to play it. */
function useHeroClip(wanted: boolean) {
  const may = useMayPlay() && wanted;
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

  return { may, video, stopped, toggle: () => setStopped((value) => !value) };
}

/** A store with no picture: its name set quietly on a ruled ground, with its own line above and an underlined way in. Nothing borrowed. */
function ColourHero({ words }: { words: HeroWords }) {
  return (
    <section aria-label="Featured" data-hero="colour" className="bg-surface">
      <div className="n-wrap py-3 lg:py-5">
        <div className="flex min-h-[24rem] flex-col items-center justify-center gap-6 border border-primary/45 px-5 py-14 text-center md:min-h-[28rem] lg:min-h-[34rem]">
          {words.subtitle ? (
            <p dir="auto" className="max-w-md text-small text-subtle break-words">
              {words.subtitle}
            </p>
          ) : null}
          <h1 dir="auto" className="max-w-4xl text-display text-balance break-words">
            {words.title}
          </h1>
          <span aria-hidden className="h-px w-16 bg-primary" />
          {words.button ? (
            <Link href={words.button.href} className="inline-flex min-h-11 items-center text-body n-link">
              {words.button.label}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/*
 * The hero: one picture or clip filling the screen under the strip, the words in the middle on the left over a shade, one underlined link. A store's own
 * picture wins over our clip. data-noor-bleed lets the header sit clear over it. The picture settles once as the page opens. The clip's pause button comes
 * after the words, so reading and keyboard order meet the words first.
 */
export function Hero() {
  const { store, products } = useNoor();
  // S11-B9d1: the seller's picture, with their own phone picture when they gave one.
  const pictures = heroPicturesOf(store);
  const image = pictures.wide;
  // The film is the host's (only the Theme Lab gives one). The hook runs on every render, whatever is drawn.
  const media = image ? null : (store?.heroMedia ?? null);
  const clip = useHeroClip(media !== null);
  if (!store) return null;
  const words = heroWordsOf(store, products.length > 0);
  // No data-noor-bleed here: the header stays solid over a colour block.
  if (!image && !media) return <ColourHero words={words} />;
  return (
    <section data-noor-bleed aria-label="Featured" className="relative flex h-[calc(100svh-2.75rem)] max-h-[62.5rem] min-h-[35rem] flex-col justify-center overflow-hidden bg-media">
      <div className="absolute inset-0 animate-settle">
        {image ? (
          <picture>
            {pictures.phone ? <source media={HERO_PHONE_MEDIA} srcSet={pictures.phone} /> : null}
            <img src={image} alt="" fetchPriority="high" width={1600} height={900} className="absolute inset-0 size-full object-cover" />
          </picture>
        ) : media ? (
          <>
            {/* Drawn by the server, so there is no gap before the clip. */}
            <img src={media.posterUrl} alt="" fetchPriority="high" width={1280} height={720} className="absolute inset-0 size-full object-cover" />
            {clip.may ? <video ref={clip.video} src={media.videoUrl} poster={media.posterUrl} muted loop playsInline preload="auto" aria-hidden width={1280} height={720} className="absolute inset-0 size-full object-cover animate-fade" /> : null}
          </>
        ) : null}
      </div>
      <span aria-hidden className="absolute inset-x-0 top-0 h-32 n-scrim-top" />
      <span aria-hidden className="absolute inset-0 n-scrim-hero" />
      <div className="n-wrap relative flex flex-col items-start gap-5 pt-16 text-on-media animate-rise">
        {words.subtitle ? (
          <p dir="auto" className="max-w-md text-small">
            {words.subtitle}
          </p>
        ) : null}
        <h1 dir="auto" className="max-w-3xl text-display text-balance break-words">
          {words.title}
        </h1>
        {words.button ? (
          <Link href={words.button.href} className="inline-flex min-h-11 items-center text-body n-link">
            {words.button.label}
          </Link>
        ) : null}
      </div>
      {clip.may ? (
        <button type="button" onClick={clip.toggle} aria-label={clip.stopped ? "Play the background video" : "Pause the background video"} className="absolute end-3 bottom-3 inline-flex size-11 items-center justify-center text-on-media active:opacity-60">
          {clip.stopped ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
        </button>
      ) : null}
    </section>
  );
}
