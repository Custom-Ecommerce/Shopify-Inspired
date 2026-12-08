import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";

/** Canonical origin for marketing URLs. Used by metadataBase, sitemap and robots. */
export const SITE_URL = new URL(`https://${BRAND.domain}`);

export interface PageMetaInput {
  /** Page title. The root title template adds "| Markazify" automatically. Without one (the home page) the site's default title is used. */
  title?: string;
  /** 120 to 160 characters, plain words, written for shop owners. Sprint 15 phase 3: it comes from the site content; when it is empty the page inherits the site's default description. */
  description?: string;
  /** Route path such as "/features". Used for the canonical URL. */
  path: string;
}

/**
 * One helper for every marketing page so titles, descriptions, canonical URLs
 * and Open Graph tags follow the same rules. Pages must not hand-write these.
 */
export function buildPageMetadata({ title, description, path }: PageMetaInput): Metadata {
  const described = description !== undefined && description.trim() !== "" ? description.trim() : undefined;
  return {
    ...(title === undefined ? {} : { title }),
    ...(described === undefined ? {} : { description: described }),
    alternates: { canonical: path },
    openGraph: {
      title: title === undefined ? `${BRAND.name}: Sell online in Pakistan` : `${title} | ${BRAND.name}`,
      ...(described === undefined ? {} : { description: described }),
      url: path,
      siteName: BRAND.name,
      type: "website",
      locale: "en_PK",
    },
  };
}
