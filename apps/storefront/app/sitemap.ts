import type { MetadataRoute } from "next";
import { listSellerThemes } from "@markaz/platform-kit/themes";
import { SITE_URL } from "@/lib/seo";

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

export default function sitemap(): MetadataRoute.Sitemap {
  // S11-B9d1: only themes a seller can choose. A coming soon theme has a gallery card but is not offered to search engines; an archived one is a 404.
  const themePaths = listSellerThemes().map((entry) => `/themes/${entry.slug}`);

  return [...STATIC_PATHS, ...themePaths].map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
