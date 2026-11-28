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
 * TODO(assets): when the files exist in public/themes/, add an entry here, for example
 * perfecto: { desktop: "/themes/perfecto-desktop.webp", mobile: "/themes/perfecto-mobile.webp" }.
 * Until then each theme shows the flat device mockup.
 */
const SCREENSHOTS: Record<string, ThemeScreenshot> = {};

export interface ThemeItem {
  id: string;
  name: string;
  description: string;
  /** S11-B1 (owner decision 2026-11-28): every theme is on every plan, so every theme is free to use. */
  tier: "free";
  screenshot: ThemeScreenshot | null;
  /** Sprint 7 (D-115): not finished. Shown as "Coming soon", with no live demo link. */
  comingSoon: boolean;
}

/** Builds the marketing view of one manifest entry. Copy is limited to what the manifest states. */
export function toThemeItem(entry: { slug: string; label: string; tier: string; status?: string }): ThemeItem {
  return {
    id: entry.slug,
    name: entry.label,
    description: entry.status === "coming_soon" ? "Coming soon." : "Included on every plan, the Free plan too.",
    tier: "free",
    screenshot: SCREENSHOTS[entry.slug] ?? null,
    comingSoon: entry.status === "coming_soon",
  };
}

/** Gallery entries for the home showcase and /themes. Derived from the platform manifest. */
export const THEMES: ThemeItem[] = listGalleryThemes().map(toThemeItem);
