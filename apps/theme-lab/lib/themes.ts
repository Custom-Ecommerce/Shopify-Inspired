import type { ThemeModule } from "@markaz/storefront-theme-kit";
import type { LabThemeSlug } from "./theme-slugs";

/*
 * The themes the lab can show. Themes are workspace packages (themes/<slug>, @markaz/theme-<slug>) that BOTH the lab and the storefront import, so
 * connecting a theme to the storefront later moves no theme code (S11-B4 decision). Add a new theme here and in the storefront's registration places.
 */
export const LAB_THEMES = {
  stiletto: { label: "Stiletto", load: () => import("@markaz/theme-stiletto") },
  milli: { label: "Milli", load: () => import("@markaz/theme-milli") },
  rang: { label: "Rang", load: () => import("@markaz/theme-rang") },
  noor: { label: "Noor", load: () => import("@markaz/theme-noor") },
} as const satisfies Record<LabThemeSlug, { label: string; load: () => Promise<{ default: ThemeModule }> }>;

export async function loadLabTheme(slug: string): Promise<ThemeModule> {
  const entry = Object.prototype.hasOwnProperty.call(LAB_THEMES, slug) ? LAB_THEMES[slug as keyof typeof LAB_THEMES] : LAB_THEMES.stiletto;
  return (await entry.load()).default;
}

/**
 * The font variables a theme's stylesheet expects, with LOCAL font stacks, for a theme whose fonts the lab does not load. A theme that has next/font
 * faces in the lab is in lib/theme-fonts.ts instead and needs no entry here (Milli, Rang, Noor).
 */
export const LAB_THEME_FONTS: Record<string, string> = {
  stiletto: '--custom-heading:"Bebas Neue",Impact,"Arial Narrow",sans-serif;--custom-sans:"Space Mono",ui-monospace,"Courier New",monospace;',
};

export const LAB_THEME_HTML_CLASSES: Record<string, string[]> = {
  stiletto: ["h-full", "antialiased", "font-sans"],
};
