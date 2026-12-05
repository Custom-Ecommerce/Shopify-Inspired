import type { StoreVM } from "@markaz/storefront-data";
import { stilettoSample } from "@markaz/theme-stiletto/demo";
import type { DataState } from "./settings";

/*
 * S11-B9d2: what only the lab adds to its store, for design review. The themes ship no film and no sample sections of their own; they are given here:
 * Milli, Rang and Noor their hero film (apps/theme-lab/public/theme-assets), Stiletto its sample sections. The "no-hero" state gives none of it and takes the
 * pictures away, so the lab shows exactly what a live store with no hero picture gets. Pure.
 */
export function labStore(store: StoreVM, theme: string, state: DataState): StoreVM {
  if (state === "no-hero") {
    return {
      ...store,
      bannerUrl: null,
      heroMedia: null,
      themeSample: null,
      tagline: store.tagline ?? "Made in Lahore, sent all over the country",
      themeConfig: store.themeConfig ? { ...store.themeConfig, heroImageUrl: null, heroImageMobileUrl: null } : store.themeConfig,
    };
  }
  if (theme === "stiletto") return { ...store, themeSample: stilettoSample };
  return { ...store, heroMedia: { videoUrl: "/theme-assets/" + theme + "/video/hero.mp4", posterUrl: "/theme-assets/" + theme + "/video/hero-poster.webp" } };
}
