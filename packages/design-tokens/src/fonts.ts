/**
 * Sprint 15 phase 5: the five font pairings of the platform UI (marketing site, seller portal, admin console), the second axis beside the colour theme.
 * One list, used by the admin picker, the user menu, the public endpoint's whitelist, the CSS generator (scripts/build-fonts.mjs) and every layout.
 *
 * NOT here: the seller STOREFRONT fonts. A store keeps its theme's own faces.
 *
 * All faces are self-hosted (fonts/<folder>/, each with its licence beside it, all SIL Open Font License 1.1) and served by each app from /mz-fonts/v1/.
 */

export const FONT_IDS = ['classic', 'modern', 'friendly', 'editorial', 'bold'] as const;
export type FontId = (typeof FONT_IDS)[number];

/** Used when nothing else is chosen, and whenever a lookup fails. */
export const DEFAULT_FONT_ID: FontId = 'classic';

/** Where the apps serve the font files from. A changed file gets a new folder, so the files can be cached for a year. */
export const FONT_PUBLIC_PATH = '/mz-fonts/v1/';

export interface FontFile {
  /** The file name under fonts/<folder>/ and under /mz-fonts/v1/. */
  file: string;
  weight: string;
  subset: 'latin' | 'latin-ext' | 'arabic';
}

export interface FontFamily {
  /** The CSS family name, prefixed so a font installed on the visitor's machine is never mistaken for ours. */
  css: string;
  name: string;
  folder: string;
  files: readonly FontFile[];
  /**
   * A local font scaled to take the same room as the web font, so nothing moves when the web font arrives. `regular` and `strong` are size-adjust percentages
   * (width of the web face over the local face, measured in a browser on the marketing site's own text: regular text, and headings in the weight the pairing uses
   * against the local bold face). `ascent`, `descent` and `lineGap` are the web font's own metrics in percent of the em; the generator divides them by the
   * size-adjust. null for the mono and Urdu faces.
   */
  fallback: { local: 'Arial' | 'Times New Roman'; regular: number; strong: number; ascent: number; descent: number; lineGap: number } | null;
}

const variable = (folder: string, weight: string): FontFile[] => [
  { file: `${folder}-latin-wght-normal.woff2`, weight, subset: 'latin' },
  { file: `${folder}-latin-ext-wght-normal.woff2`, weight, subset: 'latin-ext' },
];

const statics = (folder: string, weights: readonly string[]): FontFile[] =>
  weights.flatMap((weight) => [
    { file: `${folder}-latin-${weight}-normal.woff2`, weight, subset: 'latin' as const },
    { file: `${folder}-latin-ext-${weight}-normal.woff2`, weight, subset: 'latin-ext' as const },
  ]);

export const FONT_FAMILIES = {
  playfair: { css: 'MZ Playfair Display', name: 'Playfair Display', folder: 'playfair-display', files: variable('playfair-display', '400 900'), fallback: { local: 'Times New Roman', regular: 111.34, strong: 106.97, ascent: 108.2, descent: 25.1, lineGap: 0 } },
  sourceSans: { css: 'MZ Source Sans 3', name: 'Source Sans 3', folder: 'source-sans-3', files: variable('source-sans-3', '200 900'), fallback: { local: 'Arial', regular: 92.92, strong: 88.32, ascent: 102.4, descent: 40, lineGap: 0 } },
  inter: { css: 'MZ Inter', name: 'Inter', folder: 'inter', files: variable('inter', '100 900'), fallback: { local: 'Arial', regular: 106.72, strong: 100.2, ascent: 96.88, descent: 24.12, lineGap: 0 } },
  poppins: { css: 'MZ Poppins', name: 'Poppins', folder: 'poppins', files: statics('poppins', ['400', '500', '600', '700']), fallback: { local: 'Arial', regular: 111.92, strong: 107, ascent: 105, descent: 35, lineGap: 10 } },
  nunito: { css: 'MZ Nunito Sans', name: 'Nunito Sans', folder: 'nunito-sans', files: variable('nunito-sans', '200 1000'), fallback: { local: 'Arial', regular: 100.8, strong: 94.92, ascent: 101.1, descent: 35.3, lineGap: 0 } },
  lora: { css: 'MZ Lora', name: 'Lora', folder: 'lora', files: variable('lora', '400 700'), fallback: { local: 'Times New Roman', regular: 115.52, strong: 110, ascent: 100.6, descent: 27.4, lineGap: 0 } },
  karla: { css: 'MZ Karla', name: 'Karla', folder: 'karla', files: variable('karla', '200 800'), fallback: { local: 'Arial', regular: 101.91, strong: 97.61, ascent: 91.7, descent: 25.2, lineGap: 0 } },
  montserrat: { css: 'MZ Montserrat', name: 'Montserrat', folder: 'montserrat', files: variable('montserrat', '100 900'), fallback: { local: 'Arial', regular: 112.24, strong: 109.24, ascent: 96.8, descent: 25.1, lineGap: 0 } },
  openSans: { css: 'MZ Open Sans', name: 'Open Sans', folder: 'open-sans', files: variable('open-sans', '300 800'), fallback: { local: 'Arial', regular: 104.77, strong: 100.07, ascent: 106.9, descent: 29.3, lineGap: 0 } },
  mono: { css: 'MZ JetBrains Mono', name: 'JetBrains Mono', folder: 'jetbrains-mono', files: variable('jetbrains-mono', '100 800'), fallback: null },
  urdu: { css: 'MZ Noto Naskh Arabic', name: 'Noto Naskh Arabic', folder: 'noto-naskh-arabic', files: [{ file: 'noto-naskh-arabic-arabic-wght-normal.woff2', weight: '400 700', subset: 'arabic' }], fallback: null },
} as const satisfies Record<string, FontFamily>;

export type FontFamilyKey = keyof typeof FONT_FAMILIES;

/** The type scale of one pairing. Sizes may be fluid (clamp); weights and line heights suit the heading face. */
export interface TypeScale {
  display: string;
  h1: string;
  h2: string;
  h3: string;
  body: string;
  small: string;
  headingWeight: number;
  headingLeading: number;
  headingTracking: string;
  textLeading: number;
}

export interface FontPairing {
  id: FontId;
  label: string;
  description: string;
  heading: FontFamilyKey;
  text: FontFamilyKey;
  scale: TypeScale;
}

export const FONT_PAIRINGS: readonly FontPairing[] = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'Playfair Display headings with Source Sans 3 text. The default.',
    heading: 'playfair',
    text: 'sourceSans',
    scale: { display: 'clamp(2.375rem, 1.65rem + 3.2vw, 3.875rem)', h1: 'clamp(2rem, 1.6rem + 1.8vw, 3rem)', h2: 'clamp(1.625rem, 1.4rem + 1vw, 2.25rem)', h3: '1.3125rem', body: '1.0625rem', small: '0.9375rem', headingWeight: 700, headingLeading: 1.14, headingTracking: '-0.01em', textLeading: 1.6 },
  },
  {
    id: 'modern',
    label: 'Modern',
    description: 'Inter for both headings and text. Plain and compact.',
    heading: 'inter',
    text: 'inter',
    scale: { display: 'clamp(2.25rem, 1.55rem + 3.1vw, 3.75rem)', h1: 'clamp(2rem, 1.6rem + 1.8vw, 3rem)', h2: 'clamp(1.625rem, 1.4rem + 1vw, 2.25rem)', h3: '1.25rem', body: '1rem', small: '0.875rem', headingWeight: 600, headingLeading: 1.12, headingTracking: '-0.025em', textLeading: 1.65 },
  },
  {
    id: 'friendly',
    label: 'Friendly',
    description: 'Poppins headings with Nunito Sans text. Round and open.',
    heading: 'poppins',
    text: 'nunito',
    scale: { display: 'clamp(2.125rem, 1.5rem + 2.8vw, 3.5rem)', h1: 'clamp(1.875rem, 1.5rem + 1.7vw, 2.75rem)', h2: 'clamp(1.5rem, 1.3rem + 0.9vw, 2.125rem)', h3: '1.25rem', body: '1.0625rem', small: '0.9375rem', headingWeight: 600, headingLeading: 1.18, headingTracking: '-0.015em', textLeading: 1.65 },
  },
  {
    id: 'editorial',
    label: 'Editorial',
    description: 'Lora headings with Karla text. Bookish and calm.',
    heading: 'lora',
    text: 'karla',
    scale: { display: 'clamp(2.25rem, 1.55rem + 3.1vw, 3.625rem)', h1: 'clamp(1.9375rem, 1.55rem + 1.7vw, 2.875rem)', h2: 'clamp(1.5625rem, 1.35rem + 0.95vw, 2.1875rem)', h3: '1.3125rem', body: '1.0625rem', small: '0.9375rem', headingWeight: 600, headingLeading: 1.16, headingTracking: '-0.01em', textLeading: 1.6 },
  },
  {
    id: 'bold',
    label: 'Bold',
    description: 'Montserrat headings with Open Sans text. Wide and strong.',
    heading: 'montserrat',
    text: 'openSans',
    scale: { display: 'clamp(2.0625rem, 1.45rem + 2.7vw, 3.375rem)', h1: 'clamp(1.8125rem, 1.45rem + 1.6vw, 2.625rem)', h2: 'clamp(1.4375rem, 1.25rem + 0.85vw, 2rem)', h3: '1.1875rem', body: '1rem', small: '0.875rem', headingWeight: 700, headingLeading: 1.18, headingTracking: '-0.02em', textLeading: 1.65 },
  },
];

/** The words every font card shows, so the five are compared on the same text. "Rs 2,600" is a sample of a price format, not an offer. */
export const FONT_SAMPLE = {
  heading: 'Your store, your way',
  body: 'Orders, delivery and payments in one place. Clear words and numbers that line up.',
  price: 'Rs 2,600',
  urdu: 'اپنی دکان آن لائن چلائیں',
} as const;

export function isFontId(value: unknown): value is FontId {
  return typeof value === 'string' && (FONT_IDS as readonly string[]).includes(value);
}

export function fontPairing(id: FontId): FontPairing {
  return FONT_PAIRINGS.find((pairing) => pairing.id === id) ?? FONT_PAIRINGS[0]!;
}

/** The cookie a user's own choice is kept in: just the pairing id. */
export const FONT_COOKIE = 'mz-font';
const FONT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Anything that is not on the whitelist is ignored (a stale or forged cookie never reaches the markup). */
export function parseFontCookie(value: string | undefined | null): FontId | null {
  return isFontId(value) ? value : null;
}

export function fontCookieAssignment(id: FontId, secure = false): string {
  return `${FONT_COOKIE}=${id}; Path=/; Max-Age=${FONT_COOKIE_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export function fontCookieRemoval(secure = false): string {
  return `${FONT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure ? '; Secure' : ''}`;
}

/** Priority: the user's cookie, then the platform default (admin), then classic. */
export function resolveFont(input: { cookie?: string | null; platform?: unknown }): FontId {
  return parseFontCookie(input.cookie ?? null) ?? (isFontId(input.platform) ? input.platform : DEFAULT_FONT_ID);
}

/** The files the first screen of a pairing needs (latin heading and text), as served paths: what a layout preloads. */
export function fontPreloads(id: FontId): string[] {
  const pairing = fontPairing(id);
  const first = (key: FontFamilyKey, weight: string): string => {
    const files: readonly FontFile[] = FONT_FAMILIES[key].files;
    const latin = files.filter((entry) => entry.subset === 'latin');
    return FONT_PUBLIC_PATH + (latin.find((entry) => entry.weight === weight) ?? latin[0]!).file;
  };
  // A family with one file per weight (Poppins) preloads the weight its headings use.
  return [...new Set([first(pairing.heading, String(pairing.scale.headingWeight)), first(pairing.text, '400')])];
}
