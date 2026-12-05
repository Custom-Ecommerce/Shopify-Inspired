"use client";

import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import type { ProductDetailVM } from "@markaz/storefront-data";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";

type GalleryImage = ProductDetailVM["gallery"][number];

function Thumbs({ images, active, onPick, label, column = false, className }: { images: GalleryImage[]; active: number; onPick: (index: number) => void; label: string; column?: boolean; className?: string }) {
  return (
    <ul aria-label={label} className={cn(column ? "flex flex-col gap-2" : "r-strip gap-2", className)}>
      {images.map((image, index) => (
        <li key={image.url + index} className="shrink-0 snap-start">
          <button type="button" aria-label={"Picture " + (index + 1)} aria-current={index === active || undefined} onClick={() => onPick(index)} className={cn("block overflow-hidden rounded-field border-2 border-transparent transition-colors duration-(--duration-fast) aria-current:border-foreground", column ? "w-full" : "w-14")}>
            <img src={smallOf(image.url)} alt="" width={80} height={107} loading="lazy" className="aspect-[3/4] w-full object-cover" />
          </button>
        </li>
      ))}
    </ul>
  );
}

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
  const side = "absolute top-1/2 z-(--z-raised) -translate-y-1/2 bg-popover/90 shadow-md";
  return (
    <Sheet open={index !== null} onOpenChange={(open) => !open && onClose()} side="full" title={"Pictures of " + title} hideTitle>
      <div onKeyDown={onKey} className="flex min-h-0 flex-1 flex-col">
        <p aria-live="polite" className="flex min-h-18 shrink-0 items-center px-5 text-small font-bold tabular-nums">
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
        {images.length > 1 ? <Thumbs images={images} active={index ?? 0} onPick={onIndex} label="All pictures" className="mx-auto max-w-full shrink-0 scroll-px-4 px-4 py-3" /> : null}
      </div>
    </Sheet>
  );
}

/*
 * Impulse's gallery. 768 and up: thumbnails down the side, one large picture. Phones: a swipe row where the next picture peeks in, with dots. Any picture
 * opens full screen.
 */
export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  const first = images[0]?.url;

  // A chosen colour puts its picture first: show it.
  useEffect(() => {
    strip.current?.scrollTo({ left: 0 });
    setActive(0);
  }, [first]);

  if (images.length === 0) return <Picture image={null} label={title} ratio="aspect-[16/9] md:aspect-[3/4]" />;
  const onScroll = (event: UIEvent<HTMLUListElement>) => {
    const element = event.currentTarget;
    const slide = element.firstElementChild as HTMLElement | null;
    const step = slide ? slide.offsetWidth + 8 : element.clientWidth;
    const atEnd = Math.abs(element.scrollLeft) >= element.scrollWidth - element.clientWidth - 2;
    setActive(atEnd ? images.length - 1 : Math.round(Math.abs(element.scrollLeft) / Math.max(1, step)));
  };
  const open = (index: number) => (
    <button type="button" aria-label={"Enlarge picture " + (index + 1) + " of " + images.length} onClick={() => setViewing(index)} className="group relative block w-full cursor-zoom-in">
      <Picture image={images[index]!} label={title} eager={index === 0} sizes="(min-width: 1024px) 45vw, (min-width: 768px) 50vw, 86vw" />
      <span aria-hidden className="absolute end-3 bottom-3 inline-flex size-10 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm">
        <Expand className="size-4" />
      </span>
    </button>
  );
  const shown = Math.min(active, images.length - 1);

  return (
    <div className="min-w-0">
      <div className={cn("hidden gap-3 md:grid", images.length > 1 ? "grid-cols-[4.5rem_minmax(0,1fr)] lg:grid-cols-[5rem_minmax(0,1fr)] lg:gap-4" : "grid-cols-1")}>
        {images.length > 1 ? (
          <div className="max-h-[40rem] overflow-y-auto">
            <Thumbs column images={images} active={shown} onPick={setActive} label="Choose a picture" />
          </div>
        ) : null}
        <div className="min-w-0">
          {open(shown)}
        </div>
      </div>
      <div className="md:hidden">
        <ul ref={strip} onScroll={onScroll} aria-label={"Pictures of " + title} className="r-strip scroll-px-4 gap-2 px-4">
          {images.map((image, index) => (
            <li key={image.url + index} className={cn("shrink-0 snap-start", images.length > 1 ? "w-[86%]" : "w-full")}>
              {open(index)}
            </li>
          ))}
        </ul>
        {images.length > 1 ? (
          <div aria-hidden className="flex justify-center gap-1.5 pt-3">
            {images.map((image, index) => (
              <span key={image.url + index} className={cn("h-2 rounded-full bg-foreground transition-[width,opacity] duration-(--duration-base)", index === shown ? "w-5" : "w-2 opacity-30")} />
            ))}
          </div>
        ) : null}
      </div>
      <Viewer images={images} index={viewing} title={title} onIndex={setViewing} onClose={() => setViewing(null)} />
    </div>
  );
}
