"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { storeFacts, type StoreFact, type StoreVM } from "@markaz/storefront-data";
import { useCodAvailable } from "@markaz/storefront-data/client";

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

/* The thin dark strip above the header, one message at a time. Nothing moves by itself: the arrows change the message. */
export function Announcement({ store }: { store: StoreVM }) {
  const cod = useCodAvailable();
  const messages = announcementMessages(store, cod);
  const [index, setIndex] = useState(0);
  const count = messages.length;
  if (count === 0) return null;
  const at = index % count;
  const step = "inline-flex size-11 shrink-0 items-center justify-center transition-opacity duration-(--duration-base) hover:opacity-70 active:opacity-50";

  return (
    <div data-block="announcement" data-inverse role="region" aria-label="Store messages" className="n-inverse">
      <div className="mx-auto flex min-h-11 max-w-2xl items-center justify-center gap-2 px-1">
        {count > 1 ? (
          <button type="button" aria-label="Previous message" onClick={() => setIndex((at - 1 + count) % count)} className={step}>
            <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
          </button>
        ) : null}
        <p dir="auto" key={at} aria-live="polite" className="min-w-0 flex-1 py-2 text-center text-caption text-balance animate-fade">
          {messages[at]}
        </p>
        {count > 1 ? (
          <button type="button" aria-label="Next message" onClick={() => setIndex((at + 1) % count)} className={step}>
            <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
