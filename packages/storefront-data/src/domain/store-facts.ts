import type { NavLinkVM, StoreVM } from "../view-models/pages";
import { storePaths } from "../view-models/paths";
import { freeDeliveryProgress } from "./free-delivery";

/*
 * What a theme may say about a store beside its products: only what the store's data says. Cash on delivery (its own setting), the delivery time and
 * free-delivery amount it saved, its returns page when it published one, and its WhatsApp number. The words around a fact add no new fact: a theme never
 * promises something the store did not say. Pure, ONE copy for every theme (moved from Milli in S11-B7); a theme adds only the icon and the layout.
 */

export type StoreFactId = "cod" | "fee" | "time" | "free" | "returns" | "whatsapp";

export interface StoreFact {
  id: StoreFactId;
  title: string;
  text: string;
  href?: string;
  /** True for another website (WhatsApp): opens in a new tab. */
  external?: boolean;
}

export interface StoreFactOptions {
  /** Whether the store takes cash on delivery. */
  cod: boolean;
  /** A product page passes its product's own delivery line. */
  deliveryLabel?: string;
  /** True when that product already ships free. */
  deliveryFree?: boolean;
  /** The footer's links, where a returns page is looked for. */
  links?: readonly NavLinkVM[];
}

export const whatsappHref = (value: string): string => (value.startsWith("http") ? value : "https://wa.me/" + value.replace(/\D/g, ""));

const RETURNS = /return|exchange|refund|واپسی/i;

/** The store's own returns page, when a footer link points at one. */
export const returnsLinkOf = (links: readonly NavLinkVM[]): NavLinkVM | undefined => links.find((link) => link.href.startsWith(storePaths.page("")) && (RETURNS.test(link.label) || RETURNS.test(link.href)));

export function storeFacts(store: Pick<StoreVM, "freeDeliveryOver" | "deliveryEstimate" | "contact" | "returnWindowDays"> | null, options: StoreFactOptions): StoreFact[] {
  // A product that already ships free says so itself; "Free delivery on orders over …" beside it would be the same fact twice.
  const free = options.deliveryFree ? null : freeDeliveryProgress(store?.freeDeliveryOver, 0);
  const time = store?.deliveryEstimate;
  const returns = returnsLinkOf(options.links ?? []);
  // S11-B9d1: the seller's own return window; with a returns page it is said beside the link.
  const days = store?.returnWindowDays && store.returnWindowDays > 0 ? store.returnWindowDays : null;
  const within = days === null ? null : "Accepted within " + days + (days === 1 ? " day" : " days");
  const whatsapp = store?.contact?.whatsapp;
  const facts: Array<StoreFact | null> = [
    options.cod ? { id: "cod", title: "Cash on delivery", text: "Pay when your order arrives" } : null,
    options.deliveryLabel
      ? // S11-B9d2: a delivery that costs nothing is never "added at checkout".
        { id: "fee", title: options.deliveryLabel, text: time ? "Delivery time: " + time : options.deliveryFree || options.deliveryLabel === "Free delivery" ? "No delivery charge" : "Added at checkout" }
      : time
        ? { id: "time", title: "Delivery time", text: time }
        : null,
    free ? { id: "free", title: "Free delivery", text: "On orders over " + free.over.formatted } : null,
    returns ? { id: "returns", title: returns.label, text: within ?? "Read the store's policy", href: returns.href } : within ? { id: "returns", title: "Returns", text: within } : null,
    whatsapp ? { id: "whatsapp", title: "WhatsApp", text: "Message the store", href: whatsappHref(whatsapp), external: true } : null,
  ];
  return facts.filter((fact): fact is StoreFact => fact !== null);
}
