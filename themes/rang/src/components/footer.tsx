"use client";

import { Mail, MapPin, MessageCircle, Moon, Phone, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { introOf, storePaths, whatsappHref, type FooterVM, type StoreVM } from "@markaz/storefront-data";
import { useColorMode } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";
import { Accordion } from "../ui/accordion";
import { SocialLinks } from "./social";
import { useRang } from "./store-context";
import { Wordmark } from "./wordmark";
import { useTrustCues } from "./trust";

const link = "inline-flex min-h-11 min-w-11 items-center gap-2.5 py-1 text-small underline-offset-4 hover:underline";

function ModeSwitch({ fallback }: { fallback: "light" | "dark" | "system" }) {
  const { drawn, setMode } = useColorMode(fallback);
  const option = (value: "light" | "dark", label: string, Icon: typeof Sun) => (
    <button type="button" aria-pressed={drawn === value} onClick={() => setMode(value)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-small font-semibold transition-colors duration-(--duration-fast)", drawn === value ? "bg-background text-foreground" : "hover:underline")}>
      <Icon aria-hidden className="size-4" />
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Colour mode" className="inline-flex rounded-full border border-current/30 p-0.5">
      {option("light", "Light", Sun)}
      {option("dark", "Dark", Moon)}
    </div>
  );
}

/*
 * The footer is a solid block (block 4): Shop, Help, Contact and the store's own words. On a phone the lists fold. Impulse has a newsletter in the fourth
 * place; we have no newsletter service, so the store speaks there instead.
 */
export function Footer({ store, footer }: { store: StoreVM; footer: FooterVM }) {
  const { categories, showWordmark } = useRang();
  const contact = store.contact;
  // The home page ends with the service band, which already says these; the footer does not say them twice.
  const onHome = usePathname() === "/";
  const found = useTrustCues(store).filter((cue) => cue.id === "cod" || cue.id === "time" || cue.id === "free");
  const facts = onHome ? [] : found;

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
      {footer.links.filter((item) => item.href !== storePaths.track()).map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={link}>
            <span dir="auto">{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  const reach =
    contact?.phone || contact?.email || contact?.address || store.openingHours ? (
      <address className="flex flex-col items-start not-italic">
        {contact?.phone ? (
          <a href={"tel:" + contact.phone.replace(/\s/g, "")} className={link}>
            <Phone aria-hidden className="size-4 shrink-0" /> <span dir="ltr">{contact.phone}</span>
          </a>
        ) : null}
        {contact?.email ? (
          <a href={"mailto:" + contact.email} className={cn(link, "break-all")}>
            <Mail aria-hidden className="size-4 shrink-0" /> {contact.email}
          </a>
        ) : null}
        {contact?.address ? (
          <span className="flex items-start gap-2.5 py-2 text-small">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span dir="auto">
              {contact.address}
              {contact.city ? ", " + contact.city : ""}
            </span>
          </span>
        ) : null}
        {store.openingHours ? (
          <p dir="auto" className="py-2 text-small">
            Opening hours: {store.openingHours}
          </p>
        ) : null}
      </address>
    ) : null;

  const columns: Array<{ id: string; title: string; body: ReactNode }> = [
    { id: "shop", title: "Shop", body: shop },
    { id: "help", title: "Help", body: help },
    ...(reach ? [{ id: "contact", title: "Contact", body: reach }] : []),
  ];
  const intro = introOf(store);
  const about = intro || contact?.whatsapp;

  return (
    <footer data-block="4" className="r-block-4">
      <div className="r-wrap flex flex-col gap-8 py-10 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14 lg:py-16">
        <Accordion idBase="footer" items={columns} className="border-current/20 md:hidden [&>*]:border-current/20 [&_button>svg]:text-current [&_h3]:font-sans [&_[data-state]>div]:text-current" />
        <div className={cn("hidden gap-6 md:grid", columns.length === 3 ? "grid-cols-[1fr_1fr_1.3fr]" : "grid-cols-2")}>
          {columns.map((column) => (
            <div key={column.id} className="min-w-0">
              <h2 className="pb-3 font-sans text-body font-bold">{column.title}</h2>
              {column.body}
            </div>
          ))}
        </div>
        {about ? (
          <div className="flex min-w-0 flex-col items-start gap-3">
            <h2 dir="auto" className="font-heading text-h3">
              {showWordmark ? <Wordmark className="h-8 w-auto" foot={false} /> : store.name}
            </h2>
            {intro ? (
              <p dir="auto" className="line-clamp-4 max-w-md text-small">
                {intro}
              </p>
            ) : null}
            {contact?.whatsapp ? (
              <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-current px-5 text-button transition-opacity hover:opacity-80">
                <MessageCircle aria-hidden className="size-4" /> WhatsApp us
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
      {facts.length > 0 ? (
        <ul aria-label="Payment and delivery" className="r-wrap flex flex-col gap-3 border-t border-current/20 py-4 text-small md:flex-row md:flex-wrap md:gap-x-10">
          {facts.map((cue) => (
            <li key={cue.id} className="flex items-center gap-2.5">
              <cue.Icon aria-hidden className="size-5 shrink-0" />
              <span>
                <strong dir="auto">{cue.title}</strong>
                {/* Only the first letter is lowered: "Rs" keeps its capital. */}
                {cue.id === "cod" ? "" : <span dir="auto"> {cue.id === "free" ? cue.text.charAt(0).toLocaleLowerCase() + cue.text.slice(1) : cue.text}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="r-wrap flex flex-col-reverse items-center gap-4 border-t border-current/20 py-5 text-caption md:flex-row md:justify-between">
        <div className="flex min-w-0 flex-col items-center gap-1 text-center md:items-start md:text-start">
          {store.footerNote ? <p dir="auto">{store.footerNote}</p> : null}
          <p dir="auto">{footer.copyright}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <SocialLinks social={store.social} />
          <ModeSwitch fallback={store.themeConfig?.colorMode ?? "light"} />
        </div>
      </div>
    </footer>
  );
}
