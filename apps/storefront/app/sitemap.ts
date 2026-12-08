import type { MetadataRoute } from "next";
import { listSellerThemes } from "@markaz/platform-kit/themes";
import { loadSiteContent } from "@/lib/site-content";
import { isLinkLive, themesModel } from "@/lib/site-view";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 60;

/** Marketing routes only. Tenant, system and API routes are never listed. */
const STATIC_PATHS = [
  "/",
  "/features",
  "/themes",
  "/pricing",
  "/about",
  "/contact",
  "/legal/terms",
  "/legal/privacy",
  "/legal/cookies",
  "/legal/refunds",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await loadSiteContent();
  // S11-B9d1: only themes a seller can choose; phase 4: only those the showcase lists, and no page that is not published.
  const listed = new Set(themesModel(site, listSellerThemes())?.items.map((item) => item.id) ?? []);
  const themePaths = listSellerThemes()
    .filter((entry) => listed.has(entry.slug))
    .map((entry) => `/themes/${entry.slug}`);

  return [...STATIC_PATHS, ...themePaths]
    .filter((path) => isLinkLive(site, path))
    .map((path) => ({
      url: new URL(path, SITE_URL).toString(),
      changeFrequency: "weekly",
      priority: path === "/" ? 1 : 0.6,
    }));
}
