import { z } from 'zod';

/*
 * Sprint 7 (S7-B7, D-115): what a seller may change in the Stiletto theme: two colours, a font from a short list, the home hero, the announcement bar and
 * four section switches. Stored in store.storefront.themeConfig and saved through the store settings group "themeConfig".
 *
 * Safety first: the seller never sends CSS. A colour is a hex value (normalised to #rrggbb), a font is a NAME from a whitelist that the theme maps to a fixed
 * font stack, and every text is plain text that the theme renders as a React text node. A link is an internal path or an https address. The schema is strict,
 * so an unknown key is a 400 that names it. Everything here is pure.
 */

// ---------------------------------------------------------------------------------------------------------- limits

export const THEME_HERO_TITLE_MAX = 80;
export const THEME_HERO_SUBTITLE_MAX = 160;
export const THEME_HERO_CTA_LABEL_MAX = 30;
export const THEME_HERO_CTA_LINK_MAX = 300;
export const THEME_ANNOUNCEMENT_MAX = 120;

/** The fonts a seller may name. `theme` keeps the theme's own fonts; the others map to the fixed stacks below. */
export const THEME_FONT_FAMILIES = ['theme', 'system', 'serif', 'rounded', 'mono'] as const;
export type ThemeFontFamily = (typeof THEME_FONT_FAMILIES)[number];

/** The font stacks, fixed here. Nothing a seller sends ever reaches a CSS value; only the name picks one. `theme` has no stack (the theme's own fonts stay). */
export const THEME_FONT_STACKS: Readonly<Record<Exclude<ThemeFontFamily, 'theme'>, string>> = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  rounded: '"Trebuchet MS", "Segoe UI Rounded", "Arial Rounded MT Bold", Verdana, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace',
};

// ---------------------------------------------------------------------------------------------------------- colour mode and accent (S11-B3)

/**
 * Sprint 11 (S11-B3, EP-35.US02.T05, FIX NOW B): the appearance a seller (and, for the mode, a shopper) may choose. `system` follows the shopper's device.
 * A theme that has no dark mode always shows light, whatever is chosen. The default is light, so a store that never chose looks exactly as before.
 */
export const THEME_COLOR_MODES = ['light', 'dark', 'system'] as const;
export type ThemeColorMode = (typeof THEME_COLOR_MODES)[number];
/** The mode a page is actually drawn in. */
export type ResolvedColorMode = 'light' | 'dark';

/** The accent presets, by id. `default` keeps the theme's own accent. A theme lists the ones it offers (THEME_APPEARANCE). */
export const THEME_ACCENT_PRESETS = ['default', 'emerald', 'teal', 'sky', 'indigo', 'rose', 'maroon', 'amber'] as const;
export type ThemeAccentPreset = (typeof THEME_ACCENT_PRESETS)[number];

export interface AccentPair {
  primary: string;
  primaryForeground: string;
  /**
   * S11-B7 (Rang): a theme with colour blocks gives every accent its own set, so changing the accent changes the whole look together. They become
   * --block-1 .. --block-4 and --block-1-foreground .. ; the theme's token file holds the set of `default`. Absent for a theme without blocks.
   */
  blocks?: ReadonlyArray<{ background: string; foreground: string }>;
}

/** The fixed colours of every preset, per mode (normalised hex only, so nothing a seller types ever reaches CSS). Each pair is at least 4.5:1. */
export const ACCENT_PRESET_TOKENS: Readonly<Record<Exclude<ThemeAccentPreset, 'default'>, { light: AccentPair; dark: AccentPair }>> = Object.freeze({
  emerald: { light: { primary: '#047857', primaryForeground: '#ffffff' }, dark: { primary: '#34d399', primaryForeground: '#022c22' } },
  teal: { light: { primary: '#0f766e', primaryForeground: '#ffffff' }, dark: { primary: '#2dd4bf', primaryForeground: '#042f2e' } },
  sky: { light: { primary: '#0369a1', primaryForeground: '#ffffff' }, dark: { primary: '#38bdf8', primaryForeground: '#082f49' } },
  indigo: { light: { primary: '#4338ca', primaryForeground: '#ffffff' }, dark: { primary: '#818cf8', primaryForeground: '#1e1b4b' } },
  rose: { light: { primary: '#be123c', primaryForeground: '#ffffff' }, dark: { primary: '#fb7185', primaryForeground: '#4c0519' } },
  maroon: { light: { primary: '#7f1d1d', primaryForeground: '#ffffff' }, dark: { primary: '#f87171', primaryForeground: '#450a0a' } },
  amber: { light: { primary: '#b45309', primaryForeground: '#ffffff' }, dark: { primary: '#fbbf24', primaryForeground: '#451a03' } },
});

/**
 * How a theme takes its look (S11-B3). `stiletto`: the Stiletto variable names (--brand-primary, ...) and the two seller colours; since D-129 also light/dark and
 * accents, which set the shadcn variables and Stiletto's action variables. `shadcn`: the shadcn/ui
 * variables (--primary, --primary-foreground, --ring, ...) from the chosen accent preset, light and/or dark. Every installed theme must have an entry (a guard
 * test checks it); an unknown slug reads as the fallback theme's entry.
 */
export interface ThemeAppearance {
  tokens: 'stiletto' | 'shadcn';
  modes: readonly ResolvedColorMode[];
  accents: readonly ThemeAccentPreset[];
  /**
   * S11-B5 (Theme Standard): the theme's own tuned colours for the accents it offers (oklch() or #rrggbb), per mode. An accent without an entry here uses the
   * platform table (ACCENT_PRESET_TOKENS). Every pair is AA-checked by the theme token check.
   */
  accentTokens?: Readonly<Partial<Record<Exclude<ThemeAccentPreset, 'default'>, { light: AccentPair; dark: AccentPair }>>>;
}

export const THEME_APPEARANCE: Readonly<Record<string, ThemeAppearance>> = Object.freeze({
  // D-129: Stiletto has light and dark and seven accents (it was light only). Default is black. Source of the pairs: docs/themes/stiletto/accents.json.
  stiletto: {
    tokens: 'stiletto',
    modes: ['light', 'dark'],
    accents: ['default', 'emerald', 'teal', 'sky', 'indigo', 'rose', 'maroon', 'amber'],
    accentTokens: {
      emerald: { light: { primary: 'oklch(0.43 0.09 160)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.8 0.13 162)', primaryForeground: 'oklch(0.17 0.03 162)' } },
      teal: { light: { primary: 'oklch(0.45 0.08 205)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.81 0.11 198)', primaryForeground: 'oklch(0.17 0.03 200)' } },
      sky: { light: { primary: 'oklch(0.47 0.17 260)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.77 0.12 250)', primaryForeground: 'oklch(0.17 0.04 255)' } },
      indigo: { light: { primary: 'oklch(0.4 0.17 300)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.76 0.12 305)', primaryForeground: 'oklch(0.17 0.04 305)' } },
      rose: { light: { primary: 'oklch(0.5 0.195 18)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.76 0.15 14)', primaryForeground: 'oklch(0.17 0.04 14)' } },
      maroon: { light: { primary: 'oklch(0.37 0.12 18)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.72 0.12 20)', primaryForeground: 'oklch(0.17 0.04 20)' } },
      amber: { light: { primary: 'oklch(0.5 0.11 55)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.82 0.13 75)', primaryForeground: 'oklch(0.2 0.04 70)' } },
    },
  },
  // S11-B6: Milli (Horizon layout). Default is near-black; emerald is its green. Source of the pairs: docs/themes/milli/accents.json.
  milli: {
    tokens: 'shadcn',
    modes: ['light', 'dark'],
    accents: ['default', 'emerald', 'teal', 'sky', 'indigo', 'rose', 'maroon', 'amber'],
    accentTokens: {
      emerald: { light: { primary: 'oklch(0.48 0.11 163)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.78 0.14 163)', primaryForeground: 'oklch(0.17 0.03 163)' } },
      teal: { light: { primary: 'oklch(0.5 0.09 192)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.8 0.12 188)', primaryForeground: 'oklch(0.17 0.03 190)' } },
      sky: { light: { primary: 'oklch(0.5 0.12 242)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.78 0.12 235)', primaryForeground: 'oklch(0.17 0.03 240)' } },
      indigo: { light: { primary: 'oklch(0.46 0.18 277)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.74 0.12 280)', primaryForeground: 'oklch(0.17 0.04 280)' } },
      rose: { light: { primary: 'oklch(0.51 0.19 12)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.76 0.13 10)', primaryForeground: 'oklch(0.17 0.04 10)' } },
      maroon: { light: { primary: 'oklch(0.39 0.13 22)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.72 0.12 22)', primaryForeground: 'oklch(0.17 0.04 22)' } },
      amber: { light: { primary: 'oklch(0.52 0.11 62)', primaryForeground: 'oklch(0.99 0 0)' }, dark: { primary: 'oklch(0.83 0.14 80)', primaryForeground: 'oklch(0.2 0.04 70)' } },
    },
  },
  // S11-B7: Rang (Impulse layout). Default is rani pink; each accent has its own four blocks. Source: docs/themes/rang/accents.json.
  rang: {
    tokens: 'shadcn',
    modes: ['light', 'dark'],
    accents: ['default', 'emerald', 'teal', 'sky', 'indigo', 'rose', 'maroon', 'amber'],
    accentTokens: {
      emerald: {
        light: { primary: 'oklch(0.52 0.13 158)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.865 0.17 108)', foreground: 'oklch(0.24 0.05 170)' }, { background: 'oklch(0.885 0.085 165)', foreground: 'oklch(0.24 0.05 170)' }, { background: 'oklch(0.52 0.13 158)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.31 0.065 172)', foreground: 'oklch(0.975 0.012 172)' }] },
        dark: { primary: 'oklch(0.8 0.16 158)', primaryForeground: 'oklch(0.17 0.04 158)', blocks: [{ background: 'oklch(0.77 0.145 108)', foreground: 'oklch(0.19 0.045 172)' }, { background: 'oklch(0.4 0.075 165)', foreground: 'oklch(0.965 0.02 165)' }, { background: 'oklch(0.46 0.13 158)', foreground: 'oklch(0.98 0.008 158)' }, { background: 'oklch(0.25 0.065 172)', foreground: 'oklch(0.965 0.014 172)' }] },
      },
      teal: {
        light: { primary: 'oklch(0.52 0.095 200)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.82 0.115 45)', foreground: 'oklch(0.23 0.045 222)' }, { background: 'oklch(0.895 0.065 200)', foreground: 'oklch(0.23 0.045 222)' }, { background: 'oklch(0.52 0.095 200)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.3 0.062 222)', foreground: 'oklch(0.975 0.012 222)' }] },
        dark: { primary: 'oklch(0.82 0.13 192)', primaryForeground: 'oklch(0.17 0.04 195)', blocks: [{ background: 'oklch(0.77 0.098 45)', foreground: 'oklch(0.19 0.045 222)' }, { background: 'oklch(0.4 0.065 200)', foreground: 'oklch(0.965 0.02 200)' }, { background: 'oklch(0.46 0.095 200)', foreground: 'oklch(0.98 0.008 200)' }, { background: 'oklch(0.25 0.062 222)', foreground: 'oklch(0.965 0.014 222)' }] },
      },
      sky: {
        light: { primary: 'oklch(0.53 0.16 250)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.875 0.16 92)', foreground: 'oklch(0.23 0.075 262)' }, { background: 'oklch(0.885 0.065 232)', foreground: 'oklch(0.23 0.075 262)' }, { background: 'oklch(0.53 0.16 250)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.29 0.09 262)', foreground: 'oklch(0.975 0.012 262)' }] },
        dark: { primary: 'oklch(0.78 0.13 240)', primaryForeground: 'oklch(0.17 0.04 245)', blocks: [{ background: 'oklch(0.77 0.136 92)', foreground: 'oklch(0.19 0.045 262)' }, { background: 'oklch(0.4 0.065 232)', foreground: 'oklch(0.965 0.02 232)' }, { background: 'oklch(0.46 0.16 250)', foreground: 'oklch(0.98 0.008 250)' }, { background: 'oklch(0.25 0.08 262)', foreground: 'oklch(0.965 0.014 262)' }] },
      },
      indigo: {
        light: { primary: 'oklch(0.47 0.22 283)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.825 0.15 70)', foreground: 'oklch(0.22 0.085 292)' }, { background: 'oklch(0.865 0.085 305)', foreground: 'oklch(0.22 0.085 292)' }, { background: 'oklch(0.47 0.22 283)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.27 0.1 305)', foreground: 'oklch(0.975 0.012 305)' }] },
        dark: { primary: 'oklch(0.75 0.13 288)', primaryForeground: 'oklch(0.17 0.05 285)', blocks: [{ background: 'oklch(0.77 0.128 70)', foreground: 'oklch(0.19 0.045 305)' }, { background: 'oklch(0.4 0.075 305)', foreground: 'oklch(0.965 0.02 305)' }, { background: 'oklch(0.46 0.16 283)', foreground: 'oklch(0.98 0.008 283)' }, { background: 'oklch(0.25 0.08 305)', foreground: 'oklch(0.965 0.014 305)' }] },
      },
      rose: {
        light: { primary: 'oklch(0.55 0.215 16)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.845 0.12 62)', foreground: 'oklch(0.24 0.07 8)' }, { background: 'oklch(0.905 0.05 12)', foreground: 'oklch(0.24 0.07 8)' }, { background: 'oklch(0.55 0.215 16)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.31 0.1 6)', foreground: 'oklch(0.975 0.012 6)' }] },
        dark: { primary: 'oklch(0.75 0.16 14)', primaryForeground: 'oklch(0.17 0.05 14)', blocks: [{ background: 'oklch(0.77 0.102 62)', foreground: 'oklch(0.19 0.045 6)' }, { background: 'oklch(0.4 0.05 12)', foreground: 'oklch(0.965 0.02 12)' }, { background: 'oklch(0.46 0.16 16)', foreground: 'oklch(0.98 0.008 16)' }, { background: 'oklch(0.25 0.08 6)', foreground: 'oklch(0.965 0.014 6)' }] },
      },
      maroon: {
        light: { primary: 'oklch(0.42 0.16 20)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.805 0.12 82)', foreground: 'oklch(0.23 0.06 25)' }, { background: 'oklch(0.905 0.048 62)', foreground: 'oklch(0.23 0.06 25)' }, { background: 'oklch(0.42 0.16 20)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.255 0.065 340)', foreground: 'oklch(0.975 0.012 340)' }] },
        dark: { primary: 'oklch(0.73 0.14 24)', primaryForeground: 'oklch(0.17 0.05 22)', blocks: [{ background: 'oklch(0.77 0.102 82)', foreground: 'oklch(0.19 0.045 340)' }, { background: 'oklch(0.4 0.048 62)', foreground: 'oklch(0.965 0.02 62)' }, { background: 'oklch(0.46 0.16 20)', foreground: 'oklch(0.98 0.008 20)' }, { background: 'oklch(0.25 0.065 340)', foreground: 'oklch(0.965 0.014 340)' }] },
      },
      amber: {
        light: { primary: 'oklch(0.55 0.14 52)', primaryForeground: 'oklch(0.99 0 0)', blocks: [{ background: 'oklch(0.845 0.165 80)', foreground: 'oklch(0.23 0.055 55)' }, { background: 'oklch(0.865 0.08 182)', foreground: 'oklch(0.23 0.055 55)' }, { background: 'oklch(0.55 0.14 52)', foreground: 'oklch(0.99 0 0)' }, { background: 'oklch(0.31 0.058 205)', foreground: 'oklch(0.975 0.012 205)' }] },
        dark: { primary: 'oklch(0.83 0.16 74)', primaryForeground: 'oklch(0.2 0.05 65)', blocks: [{ background: 'oklch(0.77 0.14 80)', foreground: 'oklch(0.19 0.045 205)' }, { background: 'oklch(0.4 0.075 182)', foreground: 'oklch(0.965 0.02 182)' }, { background: 'oklch(0.46 0.14 52)', foreground: 'oklch(0.98 0.008 52)' }, { background: 'oklch(0.25 0.058 205)', foreground: 'oklch(0.965 0.014 205)' }] },
      },
    },
  },
  // S11-B8: Noor (Prestige layout). Default is zari bronze, champagne in dark. Source: docs/themes/noor/accents.json.
  noor: {
    tokens: 'shadcn',
    modes: ['light', 'dark'],
    accents: ['default', 'emerald', 'teal', 'sky', 'indigo', 'rose', 'maroon', 'amber'],
    accentTokens: {
      emerald: { light: { primary: 'oklch(0.43 0.075 165)', primaryForeground: 'oklch(0.99 0.004 165)' }, dark: { primary: 'oklch(0.81 0.08 165)', primaryForeground: 'oklch(0.18 0.03 165)' } },
      teal: { light: { primary: 'oklch(0.44 0.065 205)', primaryForeground: 'oklch(0.99 0.004 205)' }, dark: { primary: 'oklch(0.81 0.07 200)', primaryForeground: 'oklch(0.18 0.03 205)' } },
      sky: { light: { primary: 'oklch(0.46 0.085 245)', primaryForeground: 'oklch(0.99 0.004 245)' }, dark: { primary: 'oklch(0.8 0.07 240)', primaryForeground: 'oklch(0.18 0.035 245)' } },
      indigo: { light: { primary: 'oklch(0.37 0.1 278)', primaryForeground: 'oklch(0.99 0.004 278)' }, dark: { primary: 'oklch(0.79 0.075 280)', primaryForeground: 'oklch(0.18 0.045 278)' } },
      rose: { light: { primary: 'oklch(0.48 0.1 5)', primaryForeground: 'oklch(0.99 0.004 5)' }, dark: { primary: 'oklch(0.8 0.075 8)', primaryForeground: 'oklch(0.19 0.04 5)' } },
      maroon: { light: { primary: 'oklch(0.35 0.11 22)', primaryForeground: 'oklch(0.99 0.004 22)' }, dark: { primary: 'oklch(0.77 0.095 22)', primaryForeground: 'oklch(0.18 0.05 22)' } },
      amber: { light: { primary: 'oklch(0.49 0.1 55)', primaryForeground: 'oklch(0.99 0.004 55)' }, dark: { primary: 'oklch(0.82 0.1 65)', primaryForeground: 'oklch(0.19 0.04 60)' } },
    },
  },
});

const FALLBACK_APPEARANCE_SLUG = 'stiletto';

/**
 * S11-B9b: each theme's own accent (the `default` preset), copied from its tokens.css so the seller portal can show a real swatch. A test compares the two.
 */
export const THEME_DEFAULT_ACCENT: Readonly<Record<string, { light: AccentPair; dark: AccentPair }>> = Object.freeze({
  stiletto: { light: { primary: 'oklch(0.214 0.009 43.1)', primaryForeground: 'oklch(0.986 0.002 67.8)' }, dark: { primary: 'oklch(0.955 0.008 95)', primaryForeground: 'oklch(0.17 0.004 50)' } },
  milli: { light: { primary: 'oklch(0.215 0.012 55)', primaryForeground: 'oklch(0.985 0.003 75)' }, dark: { primary: 'oklch(0.94 0.008 75)', primaryForeground: 'oklch(0.19 0.01 55)' } },
  rang: { light: { primary: 'oklch(0.53 0.215 355)', primaryForeground: 'oklch(0.99 0.004 350)' }, dark: { primary: 'oklch(0.75 0.165 355)', primaryForeground: 'oklch(0.18 0.055 355)' } },
  noor: { light: { primary: 'oklch(0.455 0.072 75)', primaryForeground: 'oklch(0.99 0.004 85)' }, dark: { primary: 'oklch(0.82 0.072 82)', primaryForeground: 'oklch(0.19 0.03 75)' } },
});

export function themeAppearanceOf(slug: string | null | undefined): ThemeAppearance {
  const own = typeof slug === 'string' && Object.prototype.hasOwnProperty.call(THEME_APPEARANCE, slug) ? THEME_APPEARANCE[slug] : undefined;
  return own ?? (THEME_APPEARANCE[FALLBACK_APPEARANCE_SLUG] as ThemeAppearance);
}

/** The cookie that keeps a shopper's own light/dark choice on a store (per host). Its value is one of THEME_COLOR_MODES. */
export const THEME_COLOR_MODE_COOKIE = 'markaz_color_mode';

export const isThemeColorMode = (value: unknown): value is ThemeColorMode => typeof value === 'string' && (THEME_COLOR_MODES as readonly string[]).includes(value);
export const isThemeAccentPreset = (value: unknown): value is ThemeAccentPreset => typeof value === 'string' && (THEME_ACCENT_PRESETS as readonly string[]).includes(value);

/**
 * The mode to draw a store in: the shopper's cookie when valid, else the seller's choice, else light. A theme without dark mode is always light, one without
 * light always dark; `system` stays `system` (the inline script decides it from the device before paint) only for a theme that has both modes.
 */
export function resolveColorMode(slug: string | null | undefined, sellerMode: unknown, shopperCookie: unknown): ThemeColorMode {
  return resolveColorModeFor(themeAppearanceOf(slug), sellerMode, shopperCookie);
}

/** resolveColorMode for a given appearance (pure; also what the tests and the Theme Lab use for a theme not registered yet). */
export function resolveColorModeFor(appearance: ThemeAppearance, sellerMode: unknown, shopperCookie: unknown): ThemeColorMode {
  if (!appearance.modes.includes('dark')) return 'light';
  if (!appearance.modes.includes('light')) return 'dark';
  return isThemeColorMode(shopperCookie) ? shopperCookie : isThemeColorMode(sellerMode) ? sellerMode : 'light';
}

/** The accent a theme draws: the chosen preset when the theme offers it, else `default` (its own). */
export function resolveAccentPreset(slug: string | null | undefined, preset: unknown): ThemeAccentPreset {
  return resolveAccentPresetFor(themeAppearanceOf(slug), preset);
}

export function resolveAccentPresetFor(appearance: ThemeAppearance, preset: unknown): ThemeAccentPreset {
  return isThemeAccentPreset(preset) && appearance.accents.includes(preset) ? preset : 'default';
}

// ---------------------------------------------------------------------------------------------------------- colours

const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const NORMAL_HEX = /^#[0-9a-f]{6}$/;

/** A colour as #rrggbb in lower case, from #rgb or #rrggbb in any case (surrounding spaces ignored); null for anything else. */
export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!HEX.test(text)) return null;
  const digits = text.slice(1).toLowerCase();
  const full = digits.length === 3 ? digits.split('').map((c) => c + c).join('') : digits;
  return '#' + full;
}

/** True for exactly a normalised colour (#rrggbb, lower case). The style builder accepts nothing else. */
export const isNormalizedHex = (value: unknown): value is string => typeof value === 'string' && NORMAL_HEX.test(value);

const hexSchema = (label: string) =>
  z
    .string({ error: label + ' must be a colour like #1a2b3c' })
    .transform((value, context) => {
      const hex = normalizeHexColor(value);
      if (hex === null) {
        context.addIssue({ code: 'custom', message: label + ' must be a colour like #1a2b3c' });
        return z.NEVER;
      }
      return hex;
    });

// ---------------------------------------------------------------------------------------------------------- text

const NO_HTML = /[<>]/;

/** One line of plain text: controls become spaces, runs of space one space; < and > are refused. An empty string or null clears it (null). */
function clearableLine(max: number, label: string) {
  return z
    .union([z.literal(''), z.null(), z.string({ error: label + ' must be text' })])
    .transform((value) => (value === null ? '' : value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()))
    .pipe(z.string().max(max, label + ' can be at most ' + max + ' characters').refine((value) => !NO_HTML.test(value), label + ' cannot contain < or >'))
    .transform((value) => (value === '' ? null : value));
}

/** A link: a path on this store ("/products", never "//host"), or a full https address. Nothing else (no javascript:, data:, http:, no user name). */
export function normalizeThemeLink(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (text === '' || text.length > THEME_HERO_CTA_LINK_MAX) return null;
  if (/[\u0000-\u001F\u007F\s\\<>"'`{}|^]/.test(text)) return null;
  if (text.startsWith('/')) return text.startsWith('//') ? null : text;
  if (!/^https:\/\/[^/]/i.test(text)) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.hostname === '' || url.username !== '' || url.password !== '') return null;
    return text;
  } catch {
    return null;
  }
}

const linkSchema = z
  .union([z.literal(''), z.null(), z.string({ error: 'the link must be text' })])
  .transform((value, context) => {
    if (value === '' || value === null) return null;
    const link = normalizeThemeLink(value);
    if (link === null) {
      context.addIssue({ code: 'custom', message: 'the link must start with / (a page of your store) or https://' });
      return z.NEVER;
    }
    return link;
  });

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
/** A reference to one of the store's own Media records (checked by the route); null removes it. */
const mediaRefSchema = z.union([z.null(), z.string().regex(OBJECT_ID, 'must be a media id')]);

// ---------------------------------------------------------------------------------------------------------- the fields

/** Every field, validated and normalised. The update schema is this with every field optional. */
export const themeConfigFields = {
  primaryColor: hexSchema('the main colour'),
  accentColor: hexSchema('the accent colour'),
  fontFamily: z.enum(THEME_FONT_FAMILIES, { error: 'choose theme, system, serif, rounded or mono' }),
  heroTitle: clearableLine(THEME_HERO_TITLE_MAX, 'the hero title'),
  heroSubtitle: clearableLine(THEME_HERO_SUBTITLE_MAX, 'the hero subtitle'),
  heroImage: mediaRefSchema,
  heroCtaLabel: clearableLine(THEME_HERO_CTA_LABEL_MAX, 'the button text'),
  heroCtaLink: linkSchema,
  announcementText: clearableLine(THEME_ANNOUNCEMENT_MAX, 'the announcement'),
  announcementEnabled: z.boolean({ error: 'announcementEnabled must be true or false' }),
  showFeatured: z.boolean({ error: 'showFeatured must be true or false' }),
  showCategories: z.boolean({ error: 'showCategories must be true or false' }),
  showReviews: z.boolean({ error: 'showReviews must be true or false' }),
  showBlog: z.boolean({ error: 'showBlog must be true or false' }),
  // S11-B3 (FIX NOW B): the appearance. Anything outside the lists is refused (400 naming the field).
  colorMode: z.enum(THEME_COLOR_MODES, { error: 'choose light, dark or system' }),
  accentPreset: z.enum(THEME_ACCENT_PRESETS, { error: 'choose an accent from the list' }),
  // S11-B9a (D-130): an optional second hero picture for phones, and the switch of the home page's About section.
  heroImageMobile: mediaRefSchema,
  showAbout: z.boolean({ error: 'showAbout must be true or false' }),
} as const;

export type ThemeConfigKey = keyof typeof themeConfigFields;
export const THEME_CONFIG_KEYS = Object.keys(themeConfigFields) as ThemeConfigKey[];

/** The settings group 'themeConfig' of PATCH /api/stores/:id. Every field optional; null for the whole group resets to the defaults. Strict. */
export const storeThemeConfigUpdateSchema = z.object(themeConfigFields).partial().strict();
export type StoreThemeConfigUpdate = z.output<typeof storeThemeConfigUpdateSchema>;

// ---------------------------------------------------------------------------------------------------------- defaults

export interface ThemeConfig {
  primaryColor: string;
  accentColor: string;
  fontFamily: ThemeFontFamily;
  heroTitle: string | null;
  heroSubtitle: string | null;
  /** A media id of the store, or null. */
  heroImage: string | null;
  heroCtaLabel: string | null;
  heroCtaLink: string | null;
  announcementText: string | null;
  announcementEnabled: boolean;
  showFeatured: boolean;
  showCategories: boolean;
  showReviews: boolean;
  showBlog: boolean;
  /** S11-B3: light, dark or system (default light). */
  colorMode: ThemeColorMode;
  /** S11-B3: an accent preset id (default: the theme's own). */
  accentPreset: ThemeAccentPreset;
  /** S11-B9a: a media id of the store (the hero on a phone), or null: the wide picture is used. */
  heroImageMobile: string | null;
  /** S11-B9a: the home page's About section (on by default). */
  showAbout: boolean;
}

/** What a store that never saved a config shows: Stiletto's own colours and fonts, its own hero, every section on. */
export const THEME_CONFIG_DEFAULTS: Readonly<ThemeConfig> = Object.freeze({
  primaryColor: '#111111',
  accentColor: '#633e2b',
  fontFamily: 'theme',
  heroTitle: null,
  heroSubtitle: null,
  heroImage: null,
  heroCtaLabel: null,
  heroCtaLink: null,
  announcementText: null,
  announcementEnabled: true,
  showFeatured: true,
  showCategories: true,
  showReviews: true,
  showBlog: true,
  colorMode: 'light',
  accentPreset: 'default',
  heroImageMobile: null,
  showAbout: true,
});

/**
 * The config of a store, defaults filled in, from whatever is stored. Tolerant: a stored value that does not pass its field's rule (an old or hand-edited
 * document) falls back to the default for THAT field, so a bad value can never reach a page. Idempotent on a valid config.
 */
export function resolveThemeConfig(stored: unknown): ThemeConfig {
  const source = typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? (stored as Record<string, unknown>) : {};
  const out: Record<string, unknown> = { ...THEME_CONFIG_DEFAULTS };
  for (const key of THEME_CONFIG_KEYS) {
    if (!(key in source) || source[key] === undefined) continue;
    const parsed = themeConfigFields[key].safeParse(source[key]);
    if (parsed.success) out[key] = parsed.data;
  }
  return out as unknown as ThemeConfig;
}

/** True when a config equals the defaults (nothing for the theme to change). */
export function isDefaultThemeConfig(config: ThemeConfig): boolean {
  return THEME_CONFIG_KEYS.every((key) => config[key] === THEME_CONFIG_DEFAULTS[key]);
}

// ---------------------------------------------------------------------------------------------------------- the public record

/** What the storefront reads: the same config, with the hero image as a URL (the media id never leaves the seller side). */
/** A stored or received text must still be plain (no < or >, within its limit); a link must still pass normalizeThemeLink. The storefront validates AGAIN. */
const publicText = (max: number) => z.string().max(max).refine((value) => !NO_HTML.test(value), 'no markup').nullable();
const publicLink = z.string().max(THEME_HERO_CTA_LINK_MAX).refine((value) => normalizeThemeLink(value) === value, 'not a safe link').nullable();

export const storefrontThemeConfigSchema = z.object({
  primaryColor: z.string().regex(NORMAL_HEX),
  accentColor: z.string().regex(NORMAL_HEX),
  fontFamily: z.enum(THEME_FONT_FAMILIES),
  heroTitle: publicText(THEME_HERO_TITLE_MAX),
  heroSubtitle: publicText(THEME_HERO_SUBTITLE_MAX),
  heroImageUrl: z.string().nullable(),
  heroCtaLabel: publicText(THEME_HERO_CTA_LABEL_MAX),
  heroCtaLink: publicLink,
  announcementText: publicText(THEME_ANNOUNCEMENT_MAX),
  announcementEnabled: z.boolean(),
  showFeatured: z.boolean(),
  showCategories: z.boolean(),
  showReviews: z.boolean(),
  showBlog: z.boolean(),
  // S11-B3: an older backend sends neither; the defaults keep its record valid (light, the theme's own accent).
  colorMode: z.enum(THEME_COLOR_MODES).default('light'),
  accentPreset: z.enum(THEME_ACCENT_PRESETS).default('default'),
  // S11-B9a: an older backend sends neither; no phone picture and the About section on.
  heroImageMobileUrl: z.string().nullable().default(null),
  showAbout: z.boolean().default(true),
});
export type StorefrontThemeConfig = z.output<typeof storefrontThemeConfigSchema>;

/** The public config of a config, given the URLs of its hero pictures (null when there is none or it cannot be read). Media ids never leave the seller side. */
export function toStorefrontThemeConfig(config: ThemeConfig, heroImageUrl: string | null, heroImageMobileUrl: string | null = null): StorefrontThemeConfig {
  const { heroImage: _heroImage, heroImageMobile: _heroImageMobile, ...rest } = config;
  return { ...rest, heroImageUrl, heroImageMobileUrl };
}

/** The defaults as the public record carries them (a store with no config, a theme demo, an older backend). */
export const STOREFRONT_THEME_CONFIG_DEFAULTS: Readonly<StorefrontThemeConfig> = Object.freeze(toStorefrontThemeConfig(THEME_CONFIG_DEFAULTS, null));

// ---------------------------------------------------------------------------------------------------------- the style

/** The font variables of a shadcn-variable theme. */
function shadcnFontVars(fontFamily: unknown): Record<string, string> {
  const font = typeof fontFamily === 'string' && Object.prototype.hasOwnProperty.call(THEME_FONT_STACKS, fontFamily) ? THEME_FONT_STACKS[fontFamily as keyof typeof THEME_FONT_STACKS] : null;
  return font === null ? {} : { '--font-sans': font, '--font-heading': font };
}

/** A colour value that may reach a stylesheet from a theme's own accent table: a normalised hex or a plain oklch() (numbers, %, spaces only). */
const SAFE_COLOUR = /^(#[0-9a-f]{6}|oklch\([0-9.%\s]+\))$/;

/** The shadcn variables of an accent preset in one mode; empty for `default` (the theme's own accent stays). A theme's own tuned pair wins over the table. */
export function accentPresetVars(preset: unknown, mode: ResolvedColorMode, overrides?: ThemeAppearance['accentTokens']): Record<string, string> {
  if (!isThemeAccentPreset(preset) || preset === 'default') return {};
  const own = overrides?.[preset]?.[mode];
  const pair = own && SAFE_COLOUR.test(own.primary) && SAFE_COLOUR.test(own.primaryForeground) ? own : ACCENT_PRESET_TOKENS[preset][mode];
  // All or none: one unsafe colour and the theme's own blocks stay.
  const blocks = pair.blocks && pair.blocks.every((block) => SAFE_COLOUR.test(block.background) && SAFE_COLOUR.test(block.foreground)) ? pair.blocks : [];
  return {
    ...Object.fromEntries(blocks.flatMap((block, index) => [['--block-' + (index + 1), block.background], ['--block-' + (index + 1) + '-foreground', block.foreground]])),
    '--primary': pair.primary,
    '--primary-foreground': pair.primaryForeground,
    '--ring': pair.primary,
    '--sidebar-primary': pair.primary,
    '--sidebar-primary-foreground': pair.primaryForeground,
    '--sidebar-ring': pair.primary,
    '--chart-1': pair.primary,
  };
}

/** Stiletto's own variable names (S7-B7): primaryColor -> --brand-primary, accentColor -> the promo and cart-badge accents, fontFamily -> its two font variables. */
function stilettoVars(config: { primaryColor?: unknown; accentColor?: unknown; fontFamily?: unknown }): Record<string, string> {
  const vars: Record<string, string> = {};
  if (isNormalizedHex(config.primaryColor)) vars['--brand-primary'] = config.primaryColor;
  if (isNormalizedHex(config.accentColor)) {
    vars['--promo-banner-button-bg'] = config.accentColor;
    vars['--nav-cart-badge-bg'] = config.accentColor;
  }
  const font = typeof config.fontFamily === 'string' && Object.prototype.hasOwnProperty.call(THEME_FONT_STACKS, config.fontFamily) ? THEME_FONT_STACKS[config.fontFamily as keyof typeof THEME_FONT_STACKS] : null;
  if (font !== null) {
    vars['--custom-sans'] = font;
    vars['--custom-heading'] = font;
  }
  return vars;
}

/**
 * The CSS custom properties of a config, for one theme and one mode (S11-B3: a per-theme token map). Built ONLY from validated values: a colour is used only when it
 * is exactly a normalised hex (#rrggbb) or comes from the fixed preset table, the font only by its NAME through the fixed stacks above. Anything else is left out
 * (the theme's own value stays), so no seller input can ever become a CSS string. The result is a plain object for a React `style` prop.
 *
 * - A `stiletto` theme (the default when no slug is given, so every Sprint 7 caller is unchanged) gets its own names here (the style prop cannot know the mode);
 *   its accent comes through themeModeStyleSheet (D-129).
 * - A `shadcn` theme gets --primary, --primary-foreground, --ring and friends from the accent preset it offers, and --font-sans / --font-heading.
 */
export function themeStyleVars(
  config: { primaryColor?: unknown; accentColor?: unknown; fontFamily?: unknown; accentPreset?: unknown },
  slug: string = FALLBACK_APPEARANCE_SLUG,
  mode: ResolvedColorMode = 'light',
): Record<string, string> {
  return themeStyleVarsFor(themeAppearanceOf(slug), config, mode);
}

/** themeStyleVars for a given appearance (pure). */
export function themeStyleVarsFor(
  appearance: ThemeAppearance,
  config: { primaryColor?: unknown; accentColor?: unknown; fontFamily?: unknown; accentPreset?: unknown },
  mode: ResolvedColorMode = 'light',
): Record<string, string> {
  if (appearance.tokens === 'stiletto') return stilettoVars(config);
  const drawn: ResolvedColorMode = appearance.modes.includes(mode) ? mode : (appearance.modes[0] ?? 'light');
  return { ...accentPresetVars(resolveAccentPresetFor(appearance, config.accentPreset), drawn, appearance.accentTokens), ...shadcnFontVars(config.fontFamily) };
}

const CSS_SLUG = /^[a-z0-9-]{2,40}$/;

/**
 * D-129: what an accent sets on Stiletto, per mode: the shadcn variables, then Stiletto's own action variables (buttons, cart badge). The buttons inside the
 * black order summary and the black cart drawer sit on black in both modes, so they take the accent's DARK pair. Every value is a var() or colour-mix written
 * here, or a checked colour of the fixed table. Empty for `default` or an accent the theme does not offer: its own black actions stay.
 */
function stilettoAccentVars(appearance: ThemeAppearance, preset: unknown, mode: ResolvedColorMode): Record<string, string> {
  const accent = resolveAccentPresetFor(appearance, preset);
  const base = accentPresetVars(accent, mode, appearance.accentTokens);
  if (Object.keys(base).length === 0) return {};
  const onBlack = accentPresetVars(accent, 'dark', appearance.accentTokens);
  const hover = 'color-mix(in oklab, var(--primary) 86%, black)';
  return {
    ...base,
    '--cta': 'var(--primary)',
    '--cta-foreground': 'var(--primary-foreground)',
    '--cta-strong': 'var(--primary)',
    '--cta-strong-foreground': 'var(--primary-foreground)',
    '--cta-strong-soft-foreground': 'var(--primary-foreground)',
    '--cta-strong-hover': hover,
    '--cta-hover-bg': hover,
    '--cta-band': onBlack['--primary'] as string,
    '--cta-band-foreground': onBlack['--primary-foreground'] as string,
    '--cta-menu': onBlack['--primary'] as string,
    '--cta-menu-foreground': onBlack['--primary-foreground'] as string,
    '--nav-cart-badge-bg': 'var(--primary)',
    '--nav-cart-badge-text': 'var(--primary-foreground)',
  };
}

/**
 * The stylesheet a shadcn-variable theme (and, for its accent, Stiletto) needs for a store's accent and font: one rule per mode the theme has, scoped to html[data-theme][data-mode]. ThemeScope
 * puts it in a <style> element, so the right colours apply as soon as the inline script sets data-mode (no flash, also for `system`). Empty for a Stiletto-token
 * theme (it uses the style prop) and when nothing changes. Every value comes from themeStyleVars (fixed tables, validated hex, fixed font stacks: no < or >).
 */
export function themeModeStyleSheet(slug: string, config: { fontFamily?: unknown; accentPreset?: unknown }): string {
  if (!Object.prototype.hasOwnProperty.call(THEME_APPEARANCE, slug)) return '';
  return themeModeStyleSheetFor(slug, themeAppearanceOf(slug), config);
}

/** themeModeStyleSheet for a given appearance (pure). */
export function themeModeStyleSheetFor(slug: string, appearance: ThemeAppearance, config: { fontFamily?: unknown; accentPreset?: unknown }): string {
  if (!CSS_SLUG.test(slug)) return '';
  const rules: string[] = [];
  for (const mode of appearance.modes) {
    // Stiletto's font and typed colours travel in the style prop; only its accent needs a per-mode rule.
    const vars = appearance.tokens === 'stiletto' ? stilettoAccentVars(appearance, config.accentPreset, mode) : themeStyleVarsFor(appearance, config, mode);
    const body = Object.entries(vars)
      .map(([name, value]) => name + ':' + value)
      .join(';');
    if (body !== '') rules.push('html[data-theme="' + slug + '"][data-mode="' + mode + '"]{' + body + '}');
  }
  return rules.join('');
}
