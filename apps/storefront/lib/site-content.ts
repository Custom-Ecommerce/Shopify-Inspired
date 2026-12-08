import "server-only";

import { cache } from "react";
import { buildSeedSections } from "@markaz/contracts/site-content-seed";
import { readPublicSiteContent } from "@markaz/contracts/site-content";
import { listGalleryThemes } from "@markaz/platform-kit/themes";
import { SITE_PREVIEW_HEADER } from "@markaz/platform-kit/site-preview";
import { SITE_CONTENT_FETCH_TAGS, SITE_CONTENT_REVALIDATE_SECONDS, makeView, resolveSiteContent, unwrapBody, type SiteView } from "@/lib/site-content-chain";
import { createLastGoodStore, defaultCacheDir } from "@/lib/site-content-store";

/**
 * Sprint 15 phase 3: the marketing site's content, for the server components. loadSiteContent() answers from the chain in lib/site-content-chain.ts and never
 * throws; React's cache() makes the header, the page and the footer of one render share ONE answer.
 */

const READ_TIMEOUT_MS = 2500;

const baseUrl = (): string => (process.env.SELLER_BACKEND_API_URL || "http://localhost:4001").replace(/\/+$/, "");

/** The themes the marketing site can show today: the platform manifest's gallery themes that are finished. */
export function galleryThemeSlugs(): string[] {
  return listGalleryThemes()
    .filter((entry) => entry.status !== "coming_soon")
    .map((entry) => entry.slug);
}

let lastReport = 0;
/** One line in the server log per minute at most, so an outage is visible without flooding. */
function report(source: string, reason: string): void {
  const now = Date.now();
  if (now - lastReport < 60_000) return;
  lastReport = now;
  console.warn("[site-content] serving the " + source + " copy: " + reason);
}

const store = createLastGoodStore(defaultCacheDir());
const seedContent = () => readPublicSiteContent({ sections: buildSeedSections({ themeSlugs: galleryThemeSlugs() }) });

async function fetchLive(): Promise<unknown | null> {
  try {
    const response = await fetch(baseUrl() + "/api/storefront/v1/site-content", {
      headers: { accept: "application/json" },
      next: { revalidate: SITE_CONTENT_REVALIDATE_SECONDS, tags: [...SITE_CONTENT_FETCH_TAGS] },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

/** The published content of the marketing site. */
export const loadSiteContent = cache(
  (): Promise<SiteView> =>
    resolveSiteContent({
      fetchLive,
      readLastGood: () => store.read(),
      writeLastGood: (content) => store.write(content),
      seed: seedContent,
      report,
    }),
);

/**
 * The DRAFT content for an admin's Preview, or null when the token is not valid (the page then answers 404). The token travels to the seller backend in a header,
 * is checked there, and the answer is never cached.
 */
export async function loadPreviewSiteContent(token: string): Promise<SiteView | null> {
  try {
    const response = await fetch(baseUrl() + "/api/storefront/v1/site-content/preview", {
      headers: { accept: "application/json", [SITE_PREVIEW_HEADER]: token },
      cache: "no-store",
      signal: AbortSignal.timeout(READ_TIMEOUT_MS * 2),
    });
    if (!response.ok) return null;
    const content = readPublicSiteContent(unwrapBody(await response.json()));
    return makeView(content, "preview", true);
  } catch {
    return null;
  }
}

/** The same read, shared by the layout and the page of one preview render. */
export const loadPreviewSiteContentOnce = cache((token: string): Promise<SiteView | null> => loadPreviewSiteContent(token));

/** The header the middleware puts a well-formed preview token in (it never trusts one from the browser). */
export const SITE_PREVIEW_TOKEN_HEADER = "x-site-preview-token";
