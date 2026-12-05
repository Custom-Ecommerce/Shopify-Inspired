import { THEME_ACCENT_PRESETS, THEME_COLOR_MODES, THEME_FONT_FAMILIES } from "@markaz/contracts/theme-config";
import type { ThemeAccentPreset, ThemeColorMode, ThemeFontFamily } from "@markaz/contracts/theme-config";
import { LAB_THEME_SLUGS } from "./theme-slugs";

/*
 * The lab's settings (S11-B4, EP-35.US03.T04): which theme, mode, accent, data state and theme config the preview frames show. The shell writes them to
 * ONE cookie; the preview pages read it on the server. Every value is checked against a fixed list, so a hand-edited cookie can only pick a default.
 */

export const LAB_COOKIE = "theme_lab";
// "no-hero" (S11-B9d2): a store with products and no hero picture, as a live store would see it (no film, no sample sections).
export const DATA_STATES = ["normal", "no-hero", "empty", "error", "slow", "sold-out"] as const;
export type DataState = (typeof DATA_STATES)[number];
export const FRAME_WIDTHS = [360, 768, 1280] as const;

export interface LabSettings {
  theme: string;
  mode: ThemeColorMode;
  accent: ThemeAccentPreset;
  state: DataState;
  font: ThemeFontFamily;
  heroTitle: string;
  announcement: string;
}

export const DEFAULT_LAB_SETTINGS: Readonly<LabSettings> = Object.freeze({
  theme: "stiletto",
  mode: "light",
  accent: "default",
  state: "normal",
  font: "theme",
  heroTitle: "",
  announcement: "",
});

const oneOf = <T extends string>(list: readonly T[], value: unknown, fallback: T): T => (typeof value === "string" && (list as readonly string[]).includes(value) ? (value as T) : fallback);
const text = (value: unknown, max: number): string => (typeof value === "string" ? value.replace(/[<>\u0000-\u001F\u007F]/g, "").slice(0, max) : "");

/** The settings from the cookie value (URL-encoded query string). Unknown or bad values read as the defaults. */
export function parseLabSettings(raw: string | null | undefined): LabSettings {
  const params = new URLSearchParams(typeof raw === "string" ? raw : "");
  const d = DEFAULT_LAB_SETTINGS;
  return {
    theme: oneOf(LAB_THEME_SLUGS, params.get("theme"), d.theme),
    mode: oneOf(THEME_COLOR_MODES, params.get("mode"), d.mode),
    accent: oneOf(THEME_ACCENT_PRESETS, params.get("accent"), d.accent),
    state: oneOf(DATA_STATES, params.get("state"), d.state),
    font: oneOf(THEME_FONT_FAMILIES, params.get("font"), d.font),
    heroTitle: text(params.get("heroTitle"), 80),
    announcement: text(params.get("announcement"), 120),
  };
}

/** The cookies a lab control writes (browser): the lab settings, and the shopper mode cookie so a theme's own mode switch and the lab agree. */
export function labCookies(settings: LabSettings): string[] {
  return [
    LAB_COOKIE + "=" + encodeURIComponent(serializeLabSettings(settings)) + "; Path=/; SameSite=Lax",
    "markaz_color_mode=" + settings.mode + "; Path=/; SameSite=Lax",
  ];
}

export function serializeLabSettings(settings: LabSettings): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(settings)) params.set(key, String(value));
  return params.toString();
}
