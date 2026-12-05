"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import type { ProductDetailVM } from "@markaz/storefront-data";
import { smallOf, srcSetOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";

type GalleryImage = ProductDetailVM["gallery"][number];
type Video = ProductDetailVM["videos"][number];

/** Full screen: one picture, previous and next (and the arrow keys), thumbnails, and a click or tap to zoom in and move around. */
function Viewer({ images, index, title, onIndex, onClose }: { images: GalleryImage[]; index: number | null; title: string; onIndex: (index: number) => void; onClose: () => void }) {
  const [zoomed, setZoomed] = useState(false);
  const image = index === null ? null : (images[index] ?? null);
  useEffect(() => setZoomed(false), [index]);
  const step = (by: number) => index !== null && onIndex((index + by + images.length) % images.length);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  };
  const side = "absolute top-1/2 z-(--z-raised) -translate-y-1/2 bg-popover/90";
  return (
    <Sheet open={index !== null} onOpenChange={(open) => !open && onClose()} side="full" title={"Pictures of " + title} hideTitle>
      <div onKeyDown={onKey} className="flex min-h-0 flex-1 flex-col">
        <p aria-live="polite" className="flex min-h-16 shrink-0 items-center px-5 text-small tabular-nums">
          {(index ?? 0) + 1} / {images.length}
        </p>
        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-0 overflow-auto">
            {image ? (
              <button type="button" aria-label={zoomed ? "Zoom out" : "Zoom in"} aria-pressed={zoomed} onClick={() => setZoomed((value) => !value)} className={cn("flex items-center justify-center", zoomed ? "w-[220%] cursor-zoom-out md:w-[160%]" : "size-full cursor-zoom-in")}>
                <img src={image.url} alt={image.alt || title} className={cn("animate-fade", zoomed ? "w-full" : "max-h-full max-w-full object-contain")} />
              </button>
            ) : null}
          </div>
          {images.length > 1 ? (
            <>
              <Button variant="ghost" size="icon" aria-label="Previous picture" onClick={() => step(-1)} className={cn(side, "start-3")}>
                <ChevronLeft aria-hidden className="size-5 rtl:rotate-180" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Next picture" onClick={() => step(1)} className={cn(side, "end-3")}>
                <ChevronRight aria-hidden className="size-5 rtl:rotate-180" />
              </Button>
            </>
          ) : null}
        </div>
        {images.length > 1 ? (
          <ul aria-label="All pictures" className="n-strip mx-auto max-w-full shrink-0 scroll-px-4 gap-2 px-4 py-3">
            {images.map((entry, at) => (
              <li key={entry.url + at} className="shrink-0 snap-start">
                <button type="button" aria-label={"Picture " + (at + 1)} aria-current={at === index || undefined} onClick={() => onIndex(at)} className="block w-14 border border-transparent aria-current:border-foreground">
                  <img src={smallOf(entry.url)} alt="" width={56} height={70} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Sheet>
  );
}

/*
 * Prestige's gallery. Wide screens: the pictures fill the left half, the first at full width, then two across, videos among them. Narrower: a swipe row with
 * a thin progress line. Any picture opens full screen.
 */
export function Gallery({ images, videos, title }: { images: GalleryImage[]; videos: Video[]; title: string }) {
  const [active, setActive] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  const first = images[0]?.url;

  // A chosen colour puts its picture first: show it.
  useEffect(() => {
    strip.current?.scrollTo({ left: 0 });
    setActive(0);
  }, [first]);

  if (images.length === 0) return <Picture image={null} label={title} ratio="aspect-[4/3] lg:aspect-[4/5]" />;
  const onScroll = (event: UIEvent<HTMLUListElement>) => {
    const element = event.currentTarget;
    const slide = element.firstElementChild as HTMLElement | null;
    const step = slide ? slide.offsetWidth + 4 : element.clientWidth;
    const atEnd = Math.abs(element.scrollLeft) >= element.scrollWidth - element.clientWidth - 2;
    setActive(atEnd ? images.length - 1 : Math.round(Math.abs(element.scrollLeft) / Math.max(1, step)));
  };
  const open = (index: number, sizes: string) => (
    <button type="button" aria-label={"Enlarge picture " + (index + 1) + " of " + images.length} onClick={() => setViewing(index)} className="block w-full cursor-zoom-in active:opacity-90">
      <Picture image={images[index]!} label={title} eager={index === 0} sizes={sizes} />
    </button>
  );
  const shown = Math.min(active, images.length - 1);
  // The first picture takes the full width; so does the last when it would otherwise sit alone beside an empty square.
  const spansBoth = (index: number) => index === 0 || (index === images.length - 1 && images.length % 2 === 0);

  return (
    <div className="min-w-0">
      <ul className="hidden grid-cols-2 gap-0.5 lg:grid">
        {images.map((image, index) => (
          <li key={image.url + index} className={cn("min-w-0", spansBoth(index) && "col-span-2")}>
            {open(index, spansBoth(index) ? "50vw" : "25vw")}
          </li>
        ))}
        {videos.map((video) => (
          <li key={video.id} className="col-span-2">
            <video src={video.url} poster={video.posterUrl ?? undefined} controls preload="none" className="w-full bg-media" />
          </li>
        ))}
      </ul>
      <div className="lg:hidden">
        {/* The reference's gallery: one picture at a time inside the page margin, the next one just peeking. */}
        <ul ref={strip} onScroll={onScroll} aria-label={"Pictures of " + title} className="n-strip gap-2 scroll-px-5 px-5 md:scroll-px-8 md:px-8">
          {images.map((image, index) => (
            <li key={image.url + index} className={cn("shrink-0 snap-start", images.length > 1 ? "w-[calc(100%-0.75rem)] md:w-[calc(100%-2rem)]" : "w-full")}>
              {open(index, "calc(100vw - 2.5rem)")}
            </li>
          ))}
        </ul>
        {images.length > 1 ? (
          <div aria-hidden className="mx-5 mt-3 h-0.5 bg-border">
            <div className="h-full bg-foreground transition-[width] duration-(--duration-base)" style={{ width: ((shown + 1) / images.length) * 100 + "%" }} />
          </div>
        ) : null}
        {videos.map((video) => (
          <video key={video.id} src={video.url} poster={video.posterUrl ?? undefined} controls preload="none" className="mt-3 w-full bg-media" />
        ))}
      </div>
      <Viewer images={images} index={viewing} title={title} onIndex={setViewing} onClose={() => setViewing(null)} />
    </div>
  );
}

/** Two of the product's other pictures side by side, large: Prestige's editorial pair. Needs three pictures, so it is not just the lead again. */
export function EditorialPair({ images, title }: { images: GalleryImage[]; title: string }) {
  if (images.length < 3) return null;
  return (
    <section aria-label={title + ", more views"} className="n-section">
      <ul className="grid md:grid-cols-2">
        {images.slice(1, 3).map((image) => (
          <li key={image.url} className="relative aspect-[4/5] overflow-hidden bg-media lg:aspect-square">
            <img src={image.url} srcSet={srcSetOf(image.url)} sizes="(min-width: 768px) 50vw, 100vw" alt={image.alt || title} width={800} height={1000} loading="lazy" className="absolute inset-0 size-full object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}
