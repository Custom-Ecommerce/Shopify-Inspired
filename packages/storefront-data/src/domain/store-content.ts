import type { CategoryVM } from "../view-models/chrome";
import type { StoreVM } from "../view-models/pages";
import { storePaths } from "../view-models/paths";
import type { ProductCardVM } from "../view-models/product-card";

/*
 * S11-B9d1: how a theme reads the seller's own words and pictures. Pure, ONE copy for every theme, so the same store says the same thing in all four.
 * Nothing is written here that the seller did not: a missing value is null and the theme leaves the part out.
 */

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};

export interface AboutContent {
  title: string;
  text: string;
  /** The seller's own About picture, or null: a theme may then use another of the store's pictures, or none. */
  imageUrl: string | null;
}

/**
 * The About part of a home page: the seller's About text, else the store description. Null when the seller switched the section off or wrote neither.
 */
export function aboutOf(store: Pick<StoreVM, "name" | "about" | "description" | "themeConfig">): AboutContent | null {
  if (store.themeConfig?.showAbout === false) return null;
  const body = text(store.about?.text) ?? text(store.description);
  if (body === null) return null;
  return { title: text(store.about?.title) ?? "About " + store.name, text: body, imageUrl: store.about?.imageUrl ?? null };
}

/** The short line about the store (a footer, a statement): the tagline, else the description. */
export const introOf = (store: Pick<StoreVM, "tagline" | "description">): string | null => text(store.tagline) ?? text(store.description);

/** Below this width a hero may draw the seller's phone picture. */
export const HERO_PHONE_MEDIA = "(max-width: 767px)";

export interface HeroPictures {
  /** The picture of a wide screen, or null: the seller gave none. */
  wide: string | null;
  /** The seller's own picture for a phone, or null: the wide one is used. */
  phone: string | null;
}

/** The hero's pictures: the theme setting, else the store's banner. A seller who uploaded only the phone picture gets it everywhere. */
export function heroPicturesOf(store: Pick<StoreVM, "bannerUrl" | "themeConfig"> | null | undefined): HeroPictures {
  const wide = store?.themeConfig?.heroImageUrl ?? store?.bannerUrl ?? null;
  const phone = store?.themeConfig?.heroImageMobileUrl ?? null;
  return wide === null ? { wide: phone, phone: null } : { wide, phone };
}

export interface HeroWords {
  title: string;
  subtitle: string | null;
  button: { label: string; href: string } | null;
}

/**
 * S11-B9d2: the words of a hero, with or without a picture. The seller's hero title, else the store's name; the seller's subtitle, else the tagline; the
 * seller's button, else a plain "Shop all" when the store has something to sell. A store with nothing to sell and no button of its own has no button.
 */
export function heroWordsOf(store: Pick<StoreVM, "name" | "tagline" | "themeConfig">, hasProducts: boolean): HeroWords {
  const config = store.themeConfig;
  const label = text(config?.heroCtaLabel);
  const link = text(config?.heroCtaLink);
  return {
    title: text(config?.heroTitle) ?? store.name,
    subtitle: text(config?.heroSubtitle) ?? text(store.tagline),
    button: label !== null || link !== null || hasProducts ? { label: label ?? "Shop all", href: link ?? storePaths.catalog } : null,
  };
}

/**
 * The first category with a picture the SELLER uploaded for it. A category without one borrows its first product's picture (view-models/chrome), so a
 * picture that is none of the products' pictures is the seller's own. Null: there is none, and a banner built on it is left out.
 */
export function categoryBannerOf(categories: readonly CategoryVM[], products: readonly Pick<ProductCardVM, "image">[]): CategoryVM | null {
  const borrowed = new Set(products.flatMap((product) => (product.image ? [product.image.url] : [])));
  return categories.find((category) => category.image !== null && !borrowed.has(category.image.url)) ?? null;
}

const XML: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };

/** A browser-tab icon for a store with no icon and no logo: the first letter of its name. */
export function letterIconDataUrl(name: string): string {
  const letter = (Array.from(name.trim())[0] ?? "S").toLocaleUpperCase().replace(/[&<>"']/g, (c) => XML[c] as string);
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#18181b'/><text x='32' y='44' font-size='36' font-family='system-ui,sans-serif' font-weight='700' text-anchor='middle' fill='#fafafa'>" +
    letter +
    "</text></svg>";
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
