import { listGalleryThemes, type ThemeManifestEntry } from "@markaz/platform-kit/themes";

export interface ThemeItem {
  id: string;
  name: string;
  /** What the platform's theme list says about the theme. */
  description: string;
  /** What it suits, from the same list ("Jewellery", "Bridal"). Empty when the list says nothing. */
  suits: readonly string[];
  /** S11-B1 (owner decision 2026-11-28): every theme is on every plan, so every theme is free to use. */
  tier: "free";
  /** The picture the admin uploaded for this theme on the Themes showcase (with its alt text), or null: the theme is then shown by its name and description only. */
  image: { url: string; alt: string } | null;
}

type ThemeEntry = Pick<ThemeManifestEntry, "slug" | "label" | "bestFor">;

/** Builds the marketing view of one manifest entry. Copy is limited to what the manifest states. A theme that is not finished is not built here: see galleryThemes. */
export function toThemeItem(entry: ThemeEntry, image: { url: string; alt: string } | null = null): ThemeItem {
  return {
    id: entry.slug,
    name: entry.label,
    description: entry.bestFor?.summary ?? "Included on every plan, the Free plan too.",
    suits: entry.bestFor?.niches ?? [],
    tier: "free",
    image,
  };
}

/**
 * The themes the marketing site can show: the platform manifest's gallery entries that are finished. Sprint 15 phase 1: a theme that is not finished (status
 * "coming_soon") is not listed at all. Sprint 15 phase 3: WHICH of them are shown, in which order and with which picture is the "Themes showcase" section of the
 * site content (lib/site-view.ts themesModel); this is only the list of themes that exist.
 */
export function galleryThemes(): ThemeManifestEntry[] {
  return listGalleryThemes().filter((entry) => entry.status !== "coming_soon");
}
