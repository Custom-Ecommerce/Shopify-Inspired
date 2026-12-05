"use client";

import { whatsappHref } from "@markaz/storefront-data";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { StoreVM } from "@markaz/storefront-data";
import { Button } from "../ui/button";
import { SocialLinks } from "./social";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;
const row = "flex min-h-11 items-center gap-3 text-body underline-offset-4 hover:underline";

/**
 * "Visit or message us": the contact fields the store filled in, each on its own, and its social links. There is no opening-hours field, so none is shown.
 * Nothing at all when the store has no way to be reached.
 */
export function VisitBand({ store }: { store: StoreVM | null }) {
  const contact = store?.contact;
  if (!store || !contact || !(contact.address || contact.phone || contact.whatsapp || contact.email)) return null;
  const place = [contact.address, contact.city].filter(Boolean).join(", ");
  return (
    <section aria-labelledby="visit-heading" className="r-wrap r-section">
      <div data-block="2" className="grid gap-8 rounded-panel p-6 r-block-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-10 lg:gap-16 lg:p-14">
        <div className="flex flex-col items-start gap-4">
          <h2 id="visit-heading" className="text-h2">
            {contact.address ? "Visit or message us" : "Get in touch"}
          </h2>
          {place ? (
            <address className="flex items-start gap-3 not-italic">
              <MapPin aria-hidden className="mt-1 size-5 shrink-0" />
              <span dir="auto" className="font-heading text-h3">
                {place}
              </span>
            </address>
          ) : null}
          {store.openingHours ? (
            <p dir="auto" className="text-small">
              <span className="font-semibold">Opening hours:</span> {store.openingHours}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3 pt-2">
            {contact.whatsapp ? (
              <Button asChild className="bg-block-2-foreground text-block-2 hover:bg-block-2-foreground/90">
                <a href={whatsappHref(contact.whatsapp)} {...external}>
                  <MessageCircle aria-hidden className="size-4" /> Message on WhatsApp
                </a>
              </Button>
            ) : null}
            {contact.address ? (
              <Button asChild variant="outline" className="border-current bg-transparent text-current hover:bg-current/10 hover:text-current">
                <a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(place)} {...external}>
                  Open in Maps
                </a>
              </Button>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col justify-between gap-5">
          <ul className="flex flex-col divide-y divide-current/20">
            {contact.phone ? (
              <li>
                <a href={"tel:" + contact.phone.replace(/\s/g, "")} className={row}>
                  <Phone aria-hidden className="size-5 shrink-0" /> <span dir="ltr">{contact.phone}</span>
                </a>
              </li>
            ) : null}
            {contact.email ? (
              <li>
                <a href={"mailto:" + contact.email} className={row}>
                  <Mail aria-hidden className="size-5 shrink-0" /> <span className="min-w-0 break-all">{contact.email}</span>
                </a>
              </li>
            ) : null}
          </ul>
          <SocialLinks social={store.social} />
        </div>
      </div>
    </section>
  );
}
