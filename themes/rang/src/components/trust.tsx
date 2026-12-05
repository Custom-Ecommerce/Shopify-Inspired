"use client";

import { Banknote, MessageCircle, PackageCheck, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { storeFacts, type StoreFact, type StoreFactId, type StoreFactOptions, type StoreVM } from "@markaz/storefront-data";
import { useCodAvailable } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";

/*
 * Trust cues: the facts come from the shared rule (storeFacts), which says only what the store's data says. Rang adds the icons and the three layouts.
 */
export interface Cue extends StoreFact {
  Icon: LucideIcon;
}

const ICONS: Record<StoreFactId, LucideIcon> = { cod: Banknote, fee: Truck, time: Truck, free: PackageCheck, returns: RotateCcw, whatsapp: MessageCircle };

export function useTrustCues(store: StoreVM | null, options: Omit<StoreFactOptions, "cod"> = {}): Cue[] {
  const cod = useCodAvailable();
  return storeFacts(store, { ...options, cod }).map((fact) => ({ ...fact, Icon: ICONS[fact.id] }));
}

type Layout = "band" | "list" | "grid" | "service";

function CueBody({ cue, layout }: { cue: Cue; layout: Layout }) {
  return (
    <>
      <cue.Icon aria-hidden className={cn("shrink-0", layout === "grid" ? "size-5" : "size-6")} />
      <span className="flex min-w-0 flex-col">
        <span dir="auto" className={cn("font-bold", layout === "grid" ? "text-caption" : "text-small")}>
          {cue.title}
        </span>
        <span className="text-caption text-muted-foreground">{cue.text}</span>
      </span>
    </>
  );
}

/** `service` is the turquoise band at the end of a page, `band` a plain strip, `grid` the two-across block beside the buy button, `list` the column beside a summary. */
export function TrustCues({ cues, layout = "list", className }: { cues: Cue[]; layout?: Layout; className?: string }) {
  if (cues.length === 0) return null;
  const list = {
    // Phones swipe along one row, so the strip stays one line tall and the products come sooner.
    band: "r-wrap r-strip scroll-px-4 gap-6 py-4 md:flex-wrap md:justify-center md:gap-x-10 md:gap-y-2 md:overflow-visible md:py-6",
    grid: "grid grid-cols-2 gap-x-3 gap-y-1 rounded-soft bg-surface p-2",
    list: "flex flex-col gap-1 rounded-soft bg-surface p-2",
    service: "grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:flex lg:justify-between",
  }[layout];
  if (layout === "service") {
    return (
      <ul className={cn(list, className)}>
        {cues.map((cue) => {
          const body = (
            <>
              <cue.Icon aria-hidden className="size-8 shrink-0" />
              <span className="flex min-w-0 flex-col">
                <span dir="auto" className="font-heading text-h3">
                  {cue.title}
                </span>
                <span className="text-small">{cue.text}</span>
              </span>
            </>
          );
          const style = "flex min-h-14 items-center gap-4 rounded-field underline-offset-4";
          return (
            <li key={cue.id} className="min-w-0 lg:flex-1">
              {!cue.href ? (
                <span className={style}>{body}</span>
              ) : cue.external ? (
                <a href={cue.href} target="_blank" rel="noopener noreferrer" className={cn(style, "hover:underline")}>
                  {body}
                </a>
              ) : (
                <Link href={cue.href} className={cn(style, "hover:underline")}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    );
  }
  const row = cn("flex min-h-12 gap-3 text-start", layout === "band" ? "items-center" : "items-start px-2 py-1.5");
  return (
    <ul className={cn(list, className)}>
      {cues.map((cue) => (
        <li key={cue.id} className={cn("min-w-0", layout === "band" && "shrink-0 snap-start")}>
          {!cue.href ? (
            <span className={row}>
              <CueBody cue={cue} layout={layout} />
            </span>
          ) : cue.external ? (
            <a href={cue.href} target="_blank" rel="noopener noreferrer" className={cn(row, "rounded-field underline-offset-4 hover:underline")}>
              <CueBody cue={cue} layout={layout} />
            </a>
          ) : (
            <Link href={cue.href} className={cn(row, "rounded-field underline-offset-4 hover:underline")}>
              <CueBody cue={cue} layout={layout} />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
