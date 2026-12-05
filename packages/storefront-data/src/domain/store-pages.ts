import type { NavLinkVM } from "../view-models/pages";
import { storePaths } from "../view-models/paths";

/*
 * S11-B9d2 (D-130): the two pages a store has without writing them. There is no platform copy: About is the seller's own About text from their settings, and
 * without it there is no About page and no link to one; Contact is the form and the seller's contacts (which the theme reads from the store). A page the
 * seller published at the same address always wins (the page route decides that first). Pure.
 */

export interface StoreWords {
  aboutTitle: string | null | undefined;
  aboutText: string | null | undefined;
  aboutImageUrl: string | null | undefined;
}

export interface SettingsPage {
  title: string;
  body: string;
  imageUrl: string | null;
}

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};

/** The page made from the store's settings for an address, or null: there is none. */
export function settingsPageOf(slug: string, words: StoreWords | null | undefined): SettingsPage | null {
  if (slug === "contact") return { title: "Contact", body: "", imageUrl: null };
  if (slug !== "about") return null;
  const body = text(words?.aboutText);
  return body === null ? null : { title: text(words?.aboutTitle) ?? "About us", body, imageUrl: words?.aboutImageUrl ?? null };
}

/** The footer links of the store's own pages: the published ones, then About (when the settings make one) and Contact, each once. */
export function storePageLinks(contentLinks: readonly NavLinkVM[], words: StoreWords | null | undefined): NavLinkVM[] {
  const links = [...contentLinks];
  const has = (href: string) => links.some((link) => link.href === href);
  if (settingsPageOf("about", words) !== null && !has(storePaths.page("about"))) links.push({ label: "About us", href: storePaths.page("about") });
  if (!has(storePaths.page("contact"))) links.push({ label: "Contact", href: storePaths.page("contact") });
  return links;
}
