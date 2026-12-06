import { THEME_SWATCHES } from './swatches.generated';

/**
 * The platform themes: what the seller portal, the admin console and the marketing site can look like. One list, used by the admin picker, the
 * public theme endpoint, the contracts whitelist and every app's layout.
 *
 * NOT here: the seller STOREFRONT themes (Stiletto, Milli, Rang, Noor). Their ids never collide with these (a store's <html data-theme> is its own slug).
 */
export const THEME_IDS = ['amber-minimal', 'caffeine', 'candyland', 'claude'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

/** Used on :root when nothing else is chosen, and whenever a lookup fails. */
export const DEFAULT_THEME_ID: ThemeId = 'amber-minimal';

export type ColorMode = 'light' | 'dark' | 'system';
export const COLOR_MODES: readonly ColorMode[] = ['light', 'dark', 'system'];

export interface ThemeInfo {
  id: ThemeId;
  label: string;
  description: string;
  /** Five swatches per mode: background, foreground, primary, secondary, accent (read from the real theme files by scripts/build.mjs). */
  preview: { light: readonly string[]; dark: readonly string[] };
}

export const THEMES: readonly ThemeInfo[] = [
  { id: 'amber-minimal', label: 'Amber Minimal', description: 'Clean and neutral with a warm amber accent. Inter type. The default.', preview: THEME_SWATCHES['amber-minimal'] },
  { id: 'caffeine', label: 'Caffeine', description: 'Warm coffee browns on soft neutrals. System type.', preview: THEME_SWATCHES.caffeine },
  { id: 'candyland', label: 'Candyland', description: 'Playful pastels: pink, sky blue and lemon. Poppins type.', preview: THEME_SWATCHES.candyland },
  { id: 'claude', label: 'Claude', description: 'Paper-warm greys with a terracotta accent. System type.', preview: THEME_SWATCHES.claude },
];

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function isColorMode(value: unknown): value is ColorMode {
  return typeof value === 'string' && (COLOR_MODES as readonly string[]).includes(value);
}

/** The cookie a user's own choice is kept in: "<theme>.<mode>", for example "caffeine.dark". Either part may be missing. */
export const THEME_COOKIE = 'mz-theme';
/** One year. */
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export interface ThemeChoice {
  theme: ThemeId | null;
  mode: ColorMode | null;
}

/** Reads the cookie value. Anything that is not on the whitelist is ignored (a stale or forged cookie never reaches the markup). */
export function parseThemeCookie(value: string | undefined | null): ThemeChoice {
  if (typeof value !== 'string' || value.length > 40) return { theme: null, mode: null };
  const [themePart, modePart, ...rest] = decodeURIComponent(value).split('.');
  if (rest.length > 0) return { theme: null, mode: null };
  return { theme: isThemeId(themePart) ? themePart : null, mode: isColorMode(modePart) ? modePart : null };
}

export function formatThemeCookie(choice: { theme?: ThemeId | null; mode?: ColorMode | null }): string {
  return `${choice.theme ?? ''}.${choice.mode ?? ''}`;
}

/** The string a browser assigns to document.cookie to keep the user's choice (no HttpOnly: the menu writes it, the server reads it on the next page). */
export function themeCookieAssignment(choice: { theme?: ThemeId | null; mode?: ColorMode | null }, secure = false): string {
  return `${THEME_COOKIE}=${encodeURIComponent(formatThemeCookie(choice))}; Path=/; Max-Age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

/** The string a browser assigns to document.cookie to REMOVE the user's own choice ("Use platform default"): the same name and path, expired. */
export function themeCookieRemoval(secure = false): string {
  return `${THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure ? '; Secure' : ''}`;
}

/** Priority: the user's cookie, then the platform default (admin), then amber-minimal. */
export function resolveTheme(input: { cookie?: string | null; platform?: unknown }): ThemeId {
  const own = parseThemeCookie(input.cookie ?? null).theme;
  if (own !== null) return own;
  return isThemeId(input.platform) ? input.platform : DEFAULT_THEME_ID;
}

/**
 * What <html> gets on the server so the first paint is already right. The `dark` class is written only for an explicit "dark" (for "system" the
 * next-themes script decides before paint, from the device).
 */
export function themeHtmlAttributes(input: { cookie?: string | null; platform?: unknown }): { 'data-theme': ThemeId; darkClass: boolean } {
  const choice = parseThemeCookie(input.cookie ?? null);
  return { 'data-theme': resolveTheme(input), darkClass: choice.mode === 'dark' };
}

/** The font CSS variables each theme needs on <html> (the font files are in fonts/). Themes not listed use the system stack. */
export const THEME_FONT_VARIABLES: Readonly<Record<ThemeId, readonly string[]>> = {
  'amber-minimal': ['--font-inter', '--font-jetbrains-mono'],
  caffeine: [],
  candyland: ['--font-poppins', '--font-roboto-mono'],
  claude: [],
};
