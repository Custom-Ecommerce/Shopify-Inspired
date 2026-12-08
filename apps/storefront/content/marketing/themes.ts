import { listGalleryThemes } from "@markaz/platform-kit/themes";

export interface ThemeScreenshot {
  /** Public path, for example /themes/<slug>-desktop.webp (about 1280x800). */
  desktop: string;
  /** Public path, for example /themes/<slug>-mobile.webp (about 390x844). Optional. */
  mobile?: string;
}

/**
 * Real theme screenshots, keyed by theme slug. Explicit and build-safe: nothing reads
 * the file system at render time.
 * A theme without an entry shows the flat device mockup. S11-B9d1: the four connected themes (the seller portal's pictures).
 */
const SCREENSHOTS: Record<string, ThemeScreenshot> = Object.fromEntries(
  ["stiletto", "milli", "rang", "noor"].map((slug) => [slug, { desktop: "/themes/" + slug + "-desktop.webp", mobile: "/themes/" + slug + "-mobile.webp" }]),
);

export interface ThemeItem {
  id: string;
  name: string;
  description: string;
  /** S11-B1 (owner decision 2026-11-28): every theme is on every plan, so every theme is free to use. */
  tier: "free";
  /** The bundled screenshot, used when the admin has not uploaded a picture for the theme. */
  screenshot: ThemeScreenshot | null;
  /** Sprint 15 phase 3: the picture the admin uploaded for this theme on the Themes showcase (with its alt text), or null. It wins over the bundled screenshot. */
  image: { url: string; alt: string } | null;
}

/** Builds the marketing view of one manifest entry. Copy is limited to what the manifest states. A theme that is not finished is not built here: see galleryThemes. */
export function toThemeItem(entry: { slug: string; label: string; tier: string; status?: string }, image: { url: string; alt: string } | null = null): ThemeItem {
  return {
    id: entry.slug,
    name: entry.label,
    description: "Included on every plan, the Free plan too.",
    tier: "free",
    screenshot: SCREENSHOTS[entry.slug] ?? null,
    image,
  };
}

/**
 * The themes the marketing site can show: the platform manifest's gallery entries that are finished. Sprint 15 phase 1: a theme that is not finished (status
 * "coming_soon") is not listed at all. Sprint 15 phase 3: WHICH of them are shown, in which order and with which picture is the "Themes showcase" section of the
 * site content (lib/site-view.ts themesModel); this is only the list of themes that exist.
 */
export function galleryThemes(): Array<{ slug: string; label: string; tier: string; status?: string }> {
  return listGalleryThemes().filter((entry) => entry.status !== "coming_soon");
}
