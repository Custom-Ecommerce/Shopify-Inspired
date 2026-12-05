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

/** More than this and the desktop grid folds the rest behind a button. */
const GRID_FIRST = 6;

function Thumbs({ images, active, onPick, label, className }: { images: GalleryImage[]; active: number; onPick: (index: number) => void; label: string; className?: string }) {
  return (
    <ul aria-label={label} className={cn("m-strip gap-2", className)}>
      {images.map((image, index) => (
        <li key={image.url + index} className="shrink-0 snap-start">
          <button type="button" aria-label={"Picture " + (index + 1)} aria-current={index === active || undefined} onClick={() => onPick(index)} className="block w-14 border-2 border-transparent transition-colors duration-(--duration-fast) aria-current:border-foreground">
            <img src={smallOf(image.url)} alt="" width={56} height={70} loading="lazy" className="aspect-[4/5] w-full object-cover" />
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

/** Phone: a full-width swipe slideshow with a counter, dots and thumbnails. Desktop: a picture grid that shows the first six. Any picture opens full screen. */
export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const strip = useRef<HTMLUListElement>(null);
  const first = images[0]?.url;

  useEffect(() => {
    strip.current?.scrollTo({ left: 0 });
    setActive(0);
  }, [first]);

  if (images.length === 0) return <Picture image={null} label={title} ratio="aspect-[16/9] md:aspect-[4/5]" />;
  const onScroll = (event: UIEvent<HTMLUListElement>) => {
    const element = event.currentTarget;
    setActive(Math.round(Math.abs(element.scrollLeft) / Math.max(1, element.clientWidth)));
  };
  const slideTo = (index: number) => {
    const slide = strip.current?.children[index] as HTMLElement | undefined;
    slide?.scrollIntoView({ block: "nearest", inline: "start", behavior: "smooth" });
  };
  // With an odd number the first picture takes the whole row, so the grid never ends on a hole.
  const wideFirst = images.length % 2 === 1;
  const limit = wideFirst ? GRID_FIRST - 1 : GRID_FIRST;

  return (
    <div className="min-w-0">
      <div className="relative">
        <ul ref={strip} onScroll={onScroll} aria-label={"Pictures of " + title} className="m-strip md:grid md:grid-cols-2 md:gap-1">
          {images.map((image, index) => (
            <li key={image.url + index} className={cn("w-full shrink-0 snap-start", wideFirst && index === 0 && "md:col-span-2", images.length === 2 && "md:col-span-2 lg:col-span-1", !all && index >= limit && "md:hidden")}>
              <button type="button" aria-label={"Enlarge picture " + (index + 1) + " of " + images.length} onClick={() => setViewing(index)} className="group relative block w-full cursor-zoom-in">
                <Picture image={image} label={title} eager={index === 0} sizes={wideFirst && index === 0 ? "(min-width: 768px) 60vw, 100vw" : images.length === 2 ? "(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw" : "(min-width: 768px) 30vw, 100vw"} />
                <span aria-hidden className="absolute end-3 bottom-3 hidden size-10 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-sm transition-opacity duration-(--duration-base) group-hover:opacity-100 group-focus-visible:opacity-100 md:inline-flex">
                  <Expand className="size-4" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {images.length > 1 ? (
          <>
            <p aria-hidden className="pointer-events-none absolute end-3 top-3 rounded-full bg-background/90 px-3 py-1 text-caption font-bold tabular-nums shadow-sm md:hidden">
              {active + 1} / {images.length}
            </p>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
              {images.map((image, index) => (
                <span key={image.url + index} className={cn("h-1.5 rounded-full bg-background shadow-sm transition-[width,opacity] duration-(--duration-base)", index === active ? "w-5" : "w-1.5 opacity-65")} />
              ))}
            </div>
          </>
        ) : null}
      </div>
      {images.length > 1 ? <Thumbs images={images} active={active} onPick={slideTo} label="Choose a picture" className="scroll-px-4 gap-2 px-4 pt-2 md:hidden" /> : null}
      {!all && images.length > limit ? (
        <div className="hidden justify-center py-4 md:flex">
          <Button variant="outline" size="md" onClick={() => setAll(true)}>
            Show all {images.length} pictures
          </Button>
        </div>
      ) : null}
      <Viewer images={images} index={viewing} title={title} onIndex={setViewing} onClose={() => setViewing(null)} />
    </div>
  );
}
