"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { introOf, storePaths, whatsappHref, type FooterVM, type StoreVM } from "@markaz/storefront-data";
import { useColorMode } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";
import { Accordion } from "../ui/accordion";
import { SocialLinks } from "./social";
import { useNoor } from "./store-context";
import { Wordmark } from "./wordmark";

const link = "inline-flex min-h-11 min-w-11 items-center text-small underline-offset-4 hover:underline";

function ModeSwitch({ fallback }: { fallback: "light" | "dark" | "system" }) {
  const { drawn, setMode } = useColorMode(fallback);
  const option = (value: "light" | "dark", label: string) => (
    <button type="button" aria-pressed={drawn === value} onClick={() => setMode(value)} className={cn("min-h-11 px-2 text-small", drawn === value ? "underline underline-offset-8" : "text-inverse-muted hover:text-inverse-foreground")}>
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Colour mode" className="inline-flex gap-1">
      {option("light", "Light")}
      {option("dark", "Dark")}
    </div>
  );
}

/*
 * The footer is the dark band: Shop, Help, Contact and the store's own words, social links and the light or dark choice, and the store's name set very large
 * across the foot. On a phone the lists fold. Prestige has a newsletter here; we have no newsletter service, so the store speaks instead.
 */
export function Footer({ store, footer }: { store: StoreVM; footer: FooterVM }) {
  const { categories, showWordmark } = useNoor();
  const contact = store.contact;

  const shop = (
    <ul>
      <li>
        <Link href={storePaths.catalog} className={link}>
          All products
        </Link>
      </li>
      {categories.slice(0, 6).map((category) => (
        <li key={category.id}>
          <Link href={category.href} className={link}>
            <span dir="auto">{category.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  const help = (
    <ul>
      <li>
        <Link href={storePaths.track()} className={link}>
          Track your order
        </Link>
      </li>
      {footer.links
        .filter((item) => item.href !== storePaths.track())
        .map((item) => (
          <li key={item.href}>
            <Link href={item.href} className={link}>
              <span dir="auto">{item.label}</span>
            </Link>
          </li>
        ))}
    </ul>
  );
  const reach =
    contact?.phone || contact?.email || contact?.address || contact?.whatsapp || store.openingHours ? (
      <address className="flex flex-col items-start not-italic">
        {contact?.phone ? (
          <a href={"tel:" + contact.phone.replace(/\s/g, "")} className={link}>
            <span dir="ltr">{contact.phone}</span>
          </a>
        ) : null}
        {contact?.whatsapp ? (
          <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={link}>
            WhatsApp
          </a>
        ) : null}
        {contact?.email ? (
          <a href={"mailto:" + contact.email} className={cn(link, "break-all")}>
            {contact.email}
          </a>
        ) : null}
        {contact?.address ? (
          <span dir="auto" className="py-2 text-small">
            {contact.address}
            {contact.city ? ", " + contact.city : ""}
          </span>
        ) : null}
        {store.openingHours ? (
          <span dir="auto" className="py-2 text-small">
            Opening hours: {store.openingHours}
          </span>
        ) : null}
      </address>
    ) : null;

  const columns: Array<{ id: string; title: string; body: ReactNode }> = [
    { id: "shop", title: "Shop", body: shop },
    { id: "help", title: "Help", body: help },
    ...(reach ? [{ id: "contact", title: "Contact", body: reach }] : []),
  ];

  return (
    <footer data-inverse className="n-inverse">
      <div className="n-wrap flex flex-col gap-10 pt-12 pb-10 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-20 lg:pt-20">
        {introOf(store) ? (
          <div className="min-w-0">
            <h2 className="font-sans text-small font-semibold">About</h2>
            <p dir="auto" className="line-clamp-5 max-w-md pt-3 text-small text-inverse-muted">
              {introOf(store)}
            </p>
          </div>
        ) : (
          <div className="max-lg:hidden" />
        )}
        <Accordion idBase="footer" items={columns} className="border-current/20 md:hidden [&>*]:border-current/20 [&_[data-state]>div]:text-inverse-muted" />
        <div className={cn("hidden gap-8 md:grid", columns.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
          {columns.map((column) => (
            <div key={column.id} className="min-w-0">
              <h2 className="pb-3 font-sans text-small font-semibold">{column.title}</h2>
              <div className="text-inverse-muted [&_a:hover]:text-inverse-foreground">{column.body}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="n-wrap flex flex-col items-center gap-2 border-t border-current/15 py-4 md:flex-row md:justify-between">
        <SocialLinks social={store.social} />
        <ModeSwitch fallback={store.themeConfig?.colorMode ?? "light"} />
      </div>
      {/* The store's name, very large: the last thing on every page. */}
      <div className="n-wrap overflow-hidden pt-6 pb-4 text-center">
        {showWordmark ? (
          <Wordmark className="mx-auto h-auto w-full max-w-5xl" />
        ) : (
          <p dir="auto" className="font-heading text-wordmark break-words">
            {store.name}
          </p>
        )}
        {store.footerNote ? (
          <p dir="auto" className="mx-auto max-w-prose pt-4 text-small text-inverse-muted">
            {store.footerNote}
          </p>
        ) : null}
        <p dir="auto" className="pt-6 text-caption text-inverse-muted">
          {footer.copyright}
        </p>
      </div>
    </footer>
  );
}
