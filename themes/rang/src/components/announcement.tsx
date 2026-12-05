"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { storeFacts, type StoreFact, type StoreVM } from "@markaz/storefront-data";
import { useCodAvailable } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";

const ROTATE_MS = 5000;
const SHOWN: ReadonlyArray<StoreFact["id"]> = ["cod", "time", "free"];

/** A fact as one line: "Delivery time: 2 days", "Free delivery on orders over Rs 5,000". */
export function factLine(fact: StoreFact): string {
  if (fact.id === "time") return fact.title + ": " + fact.text;
  if (fact.id === "free") return fact.title + " " + fact.text.charAt(0).toLowerCase() + fact.text.slice(1);
  return fact.title;
}

/** The seller's own announcement first, then what the store's settings say. Empty when there is nothing, or the seller switched the bar off. */
export function announcementMessages(store: StoreVM, cod: boolean): string[] {
  if (store.themeConfig?.announcementEnabled === false) return [];
  const own = store.themeConfig?.announcementText || store.announcement;
  const facts = storeFacts(store, { cod })
    .filter((fact) => SHOWN.includes(fact.id))
    .map(factLine);
  return [...(own ? [own] : []), ...facts];
}

/*
 * The bar above the header, one message at a time. It changes every five seconds, pauses on hover, focus or the button, and does not move at all with
 * reduced motion (the first message stays, with previous and next).
 */
export function Announcement({ store }: { store: StoreVM }) {
  const cod = useCodAvailable();
  const messages = announcementMessages(store, cod);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const count = messages.length;
  const running = count > 1 && !still && !paused && !held;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % count), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [running, count]);
  if (count === 0) return null;
  const at = index % count;
  const step = "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-opacity hover:opacity-70";
  const Toggle = paused ? Play : Pause;

  return (
    <div data-block="announcement" role="region" aria-label="Store messages" className="bg-announcement text-announcement-foreground" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="r-wrap flex min-h-11 items-center justify-center gap-1 max-md:px-1">
        {/* On a phone one control balances the other: space on the left, pause on the right. */}
        {count > 1 && !still ? <span aria-hidden className="size-11 shrink-0 md:hidden" /> : null}
        {count > 1 ? (
          <button type="button" aria-label="Previous message" onClick={() => setIndex((at - 1 + count) % count)} className={cn(step, !still && "max-md:hidden")}>
            <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
          </button>
        ) : null}
        <p dir="auto" key={at} aria-live={running ? "off" : "polite"} className={cn("min-w-0 flex-1 py-1.5 text-center text-caption font-semibold text-balance md:max-w-xl", count > 1 && "animate-fade")}>
          {messages[at]}
        </p>
        {count > 1 ? (
          <>
            <button type="button" aria-label="Next message" onClick={() => setIndex((at + 1) % count)} className={cn(step, !still && "max-md:hidden")}>
              <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
            </button>
            {still ? null : (
              <button type="button" aria-label={paused ? "Play messages" : "Pause messages"} onClick={() => setPaused((value) => !value)} className={step}>
                <Toggle aria-hidden className="size-4" />
              </button>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
