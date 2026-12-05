"use client";

import { Mail, MapPin, MessageCircle, Moon, Phone, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { introOf, storePaths, type FooterVM, type StoreVM, whatsappHref } from "@markaz/storefront-data";
import { useColorMode } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";
import { Accordion } from "../ui/accordion";
import { Button } from "../ui/button";
import { SocialLinks } from "./social";
import { useMilli } from "./store-context";
import { Wordmark } from "./wordmark";

const link = "inline-flex min-h-11 min-w-11 items-center gap-2.5 text-small underline-offset-4 hover:underline";

function ModeSwitch({ fallback }: { fallback: "light" | "dark" | "system" }) {
  const { drawn, setMode } = useColorMode(fallback);
  const option = (value: "light" | "dark", label: string, Icon: typeof Sun) => (
    <button type="button" aria-pressed={drawn === value} onClick={() => setMode(value)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-small font-semibold transition-colors duration-(--duration-fast)", drawn === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
      <Icon aria-hidden className="size-4" />
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Colour mode" className="inline-flex rounded-full bg-muted p-0.5">
      {option("light", "Light", Sun)}
      {option("dark", "Dark", Moon)}
    </div>
  );
}

/*
 * Horizon's footer has a newsletter; we have no newsletter service, so this place shows the store itself: its name and words, then Shop, Help and Contact.
 * On a phone the three lists fold, so the footer is one screen and not three. Delivery and payment facts live with the products, not here again.
 */
export function Footer({ store, footer }: { store: StoreVM; footer: FooterVM }) {
  const { categories, showWordmark } = useMilli();
  const pathname = usePathname();
  const contact = store.contact;
  // The home and About pages end with the "Visit or message us" band; the home page also has the "About" words.
  const visitAbove = pathname === "/" || pathname === storePaths.page("about");
  const aboutAbove = pathname === "/";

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
      {footer.links.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={link}>
            <span dir="auto">{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  const reach =
    !visitAbove && (contact?.phone || contact?.email || contact?.address || store.openingHours) ? (
      <address className="flex flex-col items-start not-italic">
        {contact?.phone ? (
          <a href={"tel:" + contact.phone.replace(/\s/g, "")} className={link}>
            <Phone aria-hidden className="size-4" /> <span dir="ltr">{contact.phone}</span>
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
    ...(footer.links.length > 0 ? [{ id: "help", title: "Help", body: help }] : []),
    ...(reach ? [{ id: "contact", title: "Contact", body: reach }] : []),
  ];

  return (
    <footer className="border-t border-border bg-surface">
      <div className="m-wrap grid gap-8 py-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:py-16">
        <div className="flex flex-col items-start gap-3">
          <h2 dir="auto" className="text-h2">
            {showWordmark ? <Wordmark className="h-7 w-auto" /> : store.name}
          </h2>
          {(store.tagline || !aboutAbove) && introOf(store) ? (
            <p dir="auto" className="line-clamp-3 max-w-sm text-small text-subtle">
              {introOf(store)}
            </p>
          ) : null}
          {contact?.whatsapp && !visitAbove ? (
            <Button asChild variant="outline" size="md" className="mt-1">
              <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden className="size-4" /> WhatsApp us
              </a>
            </Button>
          ) : null}
        </div>
        <Accordion idBase="footer" items={columns} className="md:hidden" />
        <div className={cn("hidden gap-6 md:grid", columns.length === 3 ? "grid-cols-[1fr_1fr_1.4fr]" : "grid-cols-2")}>
          {columns.map((column) => (
            <div key={column.id} className="min-w-0">
              <h3 className="pb-3 font-sans text-small font-bold">{column.title}</h3>
              {column.body}
            </div>
          ))}
        </div>
      </div>
      <div className="m-wrap flex flex-col-reverse items-center gap-4 border-t border-border py-5 text-caption text-muted-foreground md:flex-row md:justify-between">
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
