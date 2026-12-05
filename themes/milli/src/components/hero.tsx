"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HERO_PHONE_MEDIA, heroPicturesOf, heroWordsOf, type HeroWords } from "@markaz/storefront-data";
import { Button } from "../ui/button";
import { useMilli } from "./store-context";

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
          <button type="button" onClick={() => setStopped((value) => !value)} aria-label={stopped ? "Play the background video" : "Pause the background video"} className="absolute start-3 bottom-3 z-(--z-raised) inline-flex size-11 items-center justify-center rounded-full border border-on-media/60 bg-media-scrim text-on-media">
            {stopped ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          </button>
        </>
      ) : null}
    </>
  );
}

/** A store with no picture: its name on a calm tint of its colour, with its own line and button. Nothing borrowed. */
function ColourHero({ words }: { words: HeroWords }) {
  return (
    <section aria-label="Featured" data-hero="colour" className="bg-[color-mix(in_oklab,var(--primary)_9%,var(--background))]">
      <div className="m-wrap flex min-h-[22rem] flex-col items-center justify-center gap-5 py-16 text-center md:min-h-[26rem] lg:min-h-[32rem]">
        <h1 dir="auto" className="max-w-4xl text-display text-balance break-words">
          {words.title}
        </h1>
        {words.subtitle ? (
          <p dir="auto" className="max-w-xl text-body text-subtle break-words lg:text-h4 lg:font-medium">
            {words.subtitle}
          </p>
        ) : null}
        {words.button ? (
          <Button asChild className="mt-1 min-w-44">
            <Link href={words.button.href}>{words.button.label}</Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}

/** The one orchestrated moment: full-bleed picture, a large centred headline and one filled button. Without a picture, the colour block. */
export function Hero() {
  const { store, products } = useMilli();
  if (!store) return null;
  // S11-B9d1: the seller's picture, with their own phone picture when they gave one.
  const pictures = heroPicturesOf(store);
  const image = pictures.wide;
  const words = heroWordsOf(store, products.length > 0);
  const media = image ? null : (store.heroMedia ?? null);
  if (!image && !media) return <ColourHero words={words} />;
  return (
    <section aria-label="Featured" className="relative flex h-[70svh] max-h-[40rem] min-h-[28rem] items-end justify-center overflow-hidden bg-muted md:h-[34rem] lg:h-[clamp(34rem,78svh,46rem)] lg:max-h-none">
      {image ? (
        <picture>
          {pictures.phone ? <source media={HERO_PHONE_MEDIA} srcSet={pictures.phone} /> : null}
          <img src={image} alt="" fetchPriority="high" width={1600} height={900} className="absolute inset-0 size-full object-cover" />
        </picture>
      ) : media ? (
        <HeroVideo media={media} />
      ) : null}
      <span aria-hidden className="absolute inset-0 bg-linear-to-t from-media-scrim via-media-scrim/25 via-40% to-transparent to-70%" />
      <div className="relative flex max-w-3xl flex-col items-center gap-5 px-5 pb-16 text-center text-on-media lg:pb-20">
        <h1 dir="auto" className="text-display text-balance break-words">
          {words.title}
        </h1>
        {words.subtitle ? (
          <p dir="auto" className="max-w-xl text-body lg:text-h4 lg:font-medium">
            {words.subtitle}
          </p>
        ) : null}
        {words.button ? (
          <Button asChild variant="onMedia" className="min-w-44">
            <Link href={words.button.href}>{words.button.label}</Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
