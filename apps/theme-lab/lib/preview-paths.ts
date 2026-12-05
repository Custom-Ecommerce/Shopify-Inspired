import { extname } from "node:path";
import { LAB_THEME_SLUGS } from "./theme-slugs";

/*
 * Theme Lab: the pure rules of the two small routes. /preview/<slug>/<path> (one theme full screen) and /theme-assets/<...> (a theme's own static files,
 * the lab's own public folder first, then the storefront's). Kept here so a check covers them without a server.
 */

/** Where /preview/<slug>/<path...>?<query> goes: the store path, or null when the theme is not in the lab. Odd path parts are dropped. */
export function previewTarget(slug: string, path: readonly string[], search: string): string | null {
  if (!(LAB_THEME_SLUGS as readonly string[]).includes(slug)) return null;
  const safe = path.filter((part) => /^[A-Za-z0-9._~-]+$/.test(part) && part !== "." && part !== "..").map(encodeURIComponent).join("/");
  const query = search.startsWith("?") && search.length > 1 ? search : "";
  return "/" + safe + query;
}

export const ASSET_TYPES: Readonly<Record<string, string>> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
};

/** The content type of a theme asset path, or null when a part is not a plain name (no "..", no slash, no hidden file) or the type is not allowed. */
export function assetType(parts: readonly string[]): string | null {
  if (parts.length === 0 || parts.some((part) => !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(part) || part.includes(".."))) return null;
  return ASSET_TYPES[extname(parts[parts.length - 1] as string).toLowerCase()] ?? null;
}
