"use client";

import { whatsappHref } from "@markaz/storefront-data";
import { useStoreData } from "../../shared/context/StoreDataContext";

/** S11-B9d2: the store's own ways to be reached, beside the contact form. Only what the seller saved; nothing when they saved nothing. */
export function ContactDetails() {
  const { store } = useStoreData();
  const contact = store?.contact;
  const rows: Array<{ label: string; value: string; href?: string }> = [
    ...(contact?.whatsapp ? [{ label: "WhatsApp", value: contact.whatsapp, href: whatsappHref(contact.whatsapp) }] : []),
    ...(contact?.phone ? [{ label: "Phone", value: contact.phone, href: "tel:" + contact.phone.replace(/\s/g, "") }] : []),
    ...(contact?.email ? [{ label: "Email", value: contact.email, href: "mailto:" + contact.email }] : []),
    ...(contact?.address ? [{ label: "Address", value: [contact.address, contact.city].filter(Boolean).join(", ") }] : []),
    ...(store?.openingHours ? [{ label: "Opening hours", value: store.openingHours }] : []),
  ];
  if (rows.length === 0) return null;
  return (
    <dl data-section="contact-details" className="grid gap-4 font-sans text-[15px] text-[var(--featured-text)] sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-[12px] uppercase tracking-[0.15em] text-[var(--featured-card-muted)]">{row.label}</dt>
          <dd dir="auto" className="break-words">
            {row.href ? (
              <a href={row.href} className="inline-flex min-h-11 items-center underline underline-offset-4">
                {row.value}
              </a>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
