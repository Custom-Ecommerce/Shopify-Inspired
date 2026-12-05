import { cache } from "react";
import { cookies } from "next/headers";
import { STOREFRONT_THEME_CONFIG_DEFAULTS, storefrontThemeConfigOf } from "@markaz/storefront-data";
import type { StoreVM, StorefrontThemeConfig } from "@markaz/storefront-data";
import { createThemeDataAdapter, type ThemeDataAdapter } from "./adapter";
import { labStore } from "./lab-hero";
import { LAB_COOKIE, parseLabSettings, type LabSettings } from "./settings";
import { loadLabTheme } from "./themes";
import type { ThemeModule } from "@markaz/storefront-theme-kit";

export interface LabContext {
  settings: LabSettings;
  adapter: ThemeDataAdapter;
  theme: ThemeModule;
  /** The store view-model the theme's Layout gets, with the lab's theme config applied (validated like a live store's). */
  store: StoreVM;
  themeConfig: StorefrontThemeConfig;
}

/** The theme config the lab's panel sets, validated through the same schema as a live store's (a bad value gives the defaults). */
export function labThemeConfig(settings: LabSettings): StorefrontThemeConfig {
  return storefrontThemeConfigOf({
    themeConfig: {
      ...STOREFRONT_THEME_CONFIG_DEFAULTS,
      fontFamily: settings.font,
      heroTitle: settings.heroTitle === "" ? null : settings.heroTitle,
      announcementText: settings.announcement === "" ? null : settings.announcement,
      colorMode: settings.mode,
      accentPreset: settings.accent,
    },
  });
}

/** One read per request: the settings cookie, the adapter, the theme and the store view-model. */
export const labContext = cache(async (): Promise<LabContext> => {
  const settings = parseLabSettings((await cookies()).get(LAB_COOKIE)?.value);
  const adapter = createThemeDataAdapter(settings.state, undefined, settings.theme);
  const theme = await loadLabTheme(settings.theme);
  const themeConfig = labThemeConfig(settings);
  return { settings, adapter, theme, themeConfig, store: labStore({ ...adapter.catalogue.store, themeConfig }, settings.theme, settings.state) };
});
