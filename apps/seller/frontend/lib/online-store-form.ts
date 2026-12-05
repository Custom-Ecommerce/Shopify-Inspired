import {
  STORE_ABOUT_TEXT_MAX,
  STORE_ABOUT_TITLE_MAX,
  STORE_FAVICON_MIN_SIZE,
  STORE_FAVICON_TYPES,
  STORE_FOOTER_NOTE_MAX,
  STORE_OPENING_HOURS_MAX,
  STORE_TAGLINE_MAX,
  type StoreSettings,
} from "@markaz/contracts/store-settings";
import {
  ACCENT_PRESET_TOKENS,
  THEME_DEFAULT_ACCENT,
  isThemeAccentPreset,
  isThemeColorMode,
  themeAppearanceOf,
  type AccentPair,
  type ResolvedColorMode,
  type ThemeAccentPreset,
  type ThemeColorMode,
} from "@markaz/contracts/theme-config";
import { checkText, formFromConfig, formProblems, themeConfigPatch, type ThemeConfigForm, type ThemeConfigRead } from "./theme-config-form";
import { stableText } from "./store-settings-form";

/**
 * S11-B9b: the "Online store" page. Pure: the one draft behind its tabs, what a save sends (only what changed, as the groups of PATCH /api/stores/:id), what
 * is wrong with a typed value, and what the theme pickers show. No React and no fetch. The server checks every field again.
 */

export {
  STORE_ABOUT_TEXT_MAX,
  STORE_ABOUT_TITLE_MAX,
  STORE_FAVICON_MIN_SIZE,
  STORE_FOOTER_NOTE_MAX,
  STORE_OPENING_HOURS_MAX,
  STORE_TAGLINE_MAX,
};

export interface Picture {
  id: string;
  url: string | null;
}

export interface OnlineStoreDraft {
  /** The theme config fields the earlier editor already had (colours, font, hero words and picture, announcement, section switches). */
  look: ThemeConfigForm;
  colorMode: ThemeColorMode;
  accentPreset: ThemeAccentPreset;
  heroImageMobile: Picture | null;
  showAbout: boolean;
  tagline: string;
  favicon: Picture | null;
  aboutTitle: string;
  aboutText: string;
  aboutImage: Picture | null;
  openingHours: string;
  footerNote: string;
}

const TEXT_FIELDS = ["tagline", "aboutTitle", "aboutText", "openingHours", "footerNote"] as const;
const PICTURE_FIELDS = ["favicon", "aboutImage"] as const;

type ExtraThemeConfig = ThemeConfigRead & { colorMode?: string; accentPreset?: string; heroImageMobile?: Picture | null; showAbout?: boolean };

/** The draft for a settings answer. A store that never saved the newer fields (or an older backend) gets empty fields and the defaults. */
export function draftFromSettings(settings: Pick<StoreSettings, "themeConfig" | "content">): OnlineStoreDraft {
  const config = (settings.themeConfig ?? null) as ExtraThemeConfig | null;
  const content = settings.content;
  return {
    look: formFromConfig(config),
    colorMode: isThemeColorMode(config?.colorMode) ? config!.colorMode as ThemeColorMode : "light",
    accentPreset: isThemeAccentPreset(config?.accentPreset) ? config!.accentPreset as ThemeAccentPreset : "default",
    heroImageMobile: config?.heroImageMobile ?? null,
    showAbout: config?.showAbout ?? true,
    tagline: content?.tagline ?? "",
    favicon: content?.favicon ?? null,
    aboutTitle: content?.aboutTitle ?? "",
    aboutText: content?.aboutText ?? "",
    aboutImage: content?.aboutImage ?? null,
    openingHours: content?.openingHours ?? "",
    footerNote: content?.footerNote ?? "",
  };
}

/** A typed text as it would be saved. Line breaks stay in the About text; Windows line ends count as one. */
const savedText = (value: string): string => value.replace(/\r\n?/g, "\n").trim();

/** The PATCH body for what changed between the saved draft and the edited one, or null when nothing did. Empty text clears (null). */
export function draftPatch(saved: OnlineStoreDraft, current: OnlineStoreDraft): { themeConfig?: Record<string, unknown>; content?: Record<string, unknown> } | null {
  const themeConfig: Record<string, unknown> = { ...(themeConfigPatch(saved.look, current.look) ?? {}) };
  if (saved.colorMode !== current.colorMode) themeConfig.colorMode = current.colorMode;
  if (saved.accentPreset !== current.accentPreset) themeConfig.accentPreset = current.accentPreset;
  if ((saved.heroImageMobile?.id ?? null) !== (current.heroImageMobile?.id ?? null)) themeConfig.heroImageMobile = current.heroImageMobile?.id ?? null;
  if (saved.showAbout !== current.showAbout) themeConfig.showAbout = current.showAbout;

  const content: Record<string, unknown> = {};
  for (const key of TEXT_FIELDS) {
    const next = savedText(current[key]);
    if (savedText(saved[key]) !== next) content[key] = next === "" ? null : next;
  }
  for (const key of PICTURE_FIELDS) {
    if ((saved[key]?.id ?? null) !== (current[key]?.id ?? null)) content[key] = current[key]?.id ?? null;
  }

  const body: { themeConfig?: Record<string, unknown>; content?: Record<string, unknown> } = {};
  if (Object.keys(themeConfig).length > 0) body.themeConfig = themeConfig;
  if (Object.keys(content).length > 0) body.content = content;
  return Object.keys(body).length === 0 ? null : body;
}

export const isDraftDirty = (saved: OnlineStoreDraft, current: OnlineStoreDraft): boolean => draftPatch(saved, current) !== null;

/** Every problem of the draft, by the field the server would name, so Save is held back and the field marked before a request. */
export function draftProblems(draft: OnlineStoreDraft): Record<string, string> {
  const problems = formProblems(draft.look);
  const limits: Array<[(typeof TEXT_FIELDS)[number], number, string]> = [
    ["tagline", STORE_TAGLINE_MAX, "The tagline"],
    ["aboutTitle", STORE_ABOUT_TITLE_MAX, "The About title"],
    ["aboutText", STORE_ABOUT_TEXT_MAX, "The About text"],
    ["openingHours", STORE_OPENING_HOURS_MAX, "The opening hours"],
    ["footerNote", STORE_FOOTER_NOTE_MAX, "The footer note"],
  ];
  for (const [key, max, label] of limits) {
    const check = checkText(draft[key], max, label);
    if (!check.ok) problems["content." + key] = check.message;
  }
  return problems;
}

/** Keeps the newer server copy of what the seller did not touch, and their edits of what they did (a theme save happens apart from the draft). */
export function rebaseDraft(previousSaved: OnlineStoreDraft, nextSaved: OnlineStoreDraft, current: OnlineStoreDraft): OnlineStoreDraft {
  return stableText(previousSaved) === stableText(current) ? nextSaved : current;
}

// ------------------------------------------------------------------------------------------------------- tabs

export const ONLINE_STORE_TABS = [
  { value: "theme", label: "Theme" },
  { value: "appearance", label: "Appearance" },
  { value: "home", label: "Home page" },
  { value: "brand", label: "About and brand" },
  { value: "footer", label: "Announcement and footer" },
  { value: "trust", label: "Trust and contact" },
] as const;

export type OnlineStoreTab = (typeof ONLINE_STORE_TABS)[number]["value"];

export const isOnlineStoreTab = (value: string | null): value is OnlineStoreTab => ONLINE_STORE_TABS.some((tab) => tab.value === value);

/** Which tab holds the field the server (or the form) named, so a problem is never hidden on another tab. */
export function tabOfField(field: string): OnlineStoreTab {
  if (/colorMode|accentPreset|primaryColor|accentColor|fontFamily/.test(field)) return "appearance";
  if (/hero|show/.test(field)) return "home";
  if (/announcement|footerNote/.test(field)) return "footer";
  if (/openingHours/.test(field)) return "trust";
  return field.startsWith("theme.") ? "theme" : "brand";
}

// ------------------------------------------------------------------------------------------------------- pictures

export const PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const PICTURE_MAX_BYTES = 10 * 1024 * 1024;
export const PICTURE_RULE = "JPG, PNG, WebP or GIF, up to 10 MB.";
export const FAVICON_RULE = "Square PNG or WebP, at least " + STORE_FAVICON_MIN_SIZE + " pixels wide.";

/** What is wrong with a chosen file before it is uploaded, or null. `size` is its pixel size, when the browser could read it. */
export function pictureProblem(file: { type: string; size: number }, options: { icon?: boolean; size?: { width: number; height: number } | null } = {}): string | null {
  if (!(PICTURE_TYPES as readonly string[]).includes(file.type)) return "Choose a JPG, PNG, WebP or GIF picture.";
  if (file.size > PICTURE_MAX_BYTES) return "This picture is larger than 10 MB. Choose a smaller one.";
  if (options.icon) {
    if (!(STORE_FAVICON_TYPES as readonly string[]).includes(file.type)) return "A browser icon has to be a PNG or WebP picture.";
    const size = options.size;
    if (size && (size.width !== size.height || size.width < STORE_FAVICON_MIN_SIZE)) return FAVICON_RULE;
  }
  return null;
}

// ------------------------------------------------------------------------------------------------------- appearance

export const COLOR_MODE_OPTIONS: ReadonlyArray<{ value: ThemeColorMode; label: string; hint: string }> = [
  { value: "light", label: "Light", hint: "Shoppers see the light look." },
  { value: "dark", label: "Dark", hint: "Shoppers see the dark look." },
  { value: "system", label: "System", hint: "Follows the shopper's phone or computer." },
];

/** A theme without one of the two modes cannot offer it (nor "System", which needs both). */
export function colorModeAllowed(slug: string, mode: ThemeColorMode): boolean {
  const modes = themeAppearanceOf(slug).modes;
  return mode === "system" ? modes.includes("light") && modes.includes("dark") : modes.includes(mode as ResolvedColorMode);
}

const ACCENT_NAMES: Record<ThemeAccentPreset, string> = {
  default: "Theme's own",
  emerald: "Emerald",
  teal: "Teal",
  sky: "Sky",
  indigo: "Indigo",
  rose: "Rose",
  maroon: "Maroon",
  amber: "Amber",
};

export interface AccentOption {
  id: ThemeAccentPreset;
  label: string;
  light: AccentPair;
  dark: AccentPair;
}

/** The accents the chosen theme offers, each with its real colours (the theme's own tuned pairs; every pair is checked for contrast in contracts). */
export function accentOptions(slug: string): AccentOption[] {
  const appearance = themeAppearanceOf(slug);
  const own = THEME_DEFAULT_ACCENT[slug] ?? THEME_DEFAULT_ACCENT.stiletto!;
  return appearance.accents.map((id) => {
    const pair = id === "default" ? own : (appearance.accentTokens?.[id] ?? ACCENT_PRESET_TOKENS[id]);
    return { id, label: ACCENT_NAMES[id], light: pair.light, dark: pair.dark };
  });
}

/** The accent a theme will draw for a saved choice (a theme that does not offer it draws its own). */
export function shownAccent(slug: string, preset: ThemeAccentPreset): AccentOption {
  const options = accentOptions(slug);
  return options.find((option) => option.id === preset) ?? options[0]!;
}

/** Only Stiletto takes the seller's two typed colours (D-129: in light mode). */
export const usesOwnColours = (slug: string): boolean => themeAppearanceOf(slug).tokens === "stiletto";

// ------------------------------------------------------------------------------------------------------- the theme choice

export interface ThemeCardData {
  slug: string;
  name: string;
  connected: boolean;
  bestFor: { niches: string[]; summary: string } | null;
  supportsCardCheckout: boolean;
  isDefaultForNewStores: boolean;
}

/** The pictures of the theme cards, files of this portal (public/theme-previews). A theme without one shows its name instead. */
export const THEME_PICTURES: Readonly<Record<string, { desktop: string; mobile: string }>> = Object.freeze(
  Object.fromEntries(["stiletto", "milli", "rang", "noor"].map((slug) => [slug, { desktop: "/theme-previews/" + slug + "-desktop.webp", mobile: "/theme-previews/" + slug + "-mobile.webp" }])),
);

/** The theme the seller chose: the stored one when it is a theme they can choose (even if not connected yet), else what the store renders. */
export function chosenTheme(theme: { activeTheme: string; unavailableTheme?: string | null }, choosable: readonly string[]): string {
  return theme.unavailableTheme && choosable.includes(theme.unavailableTheme) ? theme.unavailableTheme : theme.activeTheme;
}

/** What the page says when shoppers do not see the chosen theme: not connected yet (their choice is kept), or no longer available (the fallback is shown). */
export function themeNotice(theme: { activeTheme: string; unavailableTheme?: string | null }, themes: readonly ThemeCardData[]): string | null {
  const stored = theme.unavailableTheme;
  if (!stored) return null;
  const nameOf = (slug: string) => themes.find((entry) => entry.slug === slug)?.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);
  const shown = nameOf(theme.activeTheme);
  if (themes.some((entry) => entry.slug === stored)) {
    return "You chose " + nameOf(stored) + ". It is not connected to storefronts yet, so shoppers see " + shown + " for now. Your choice is saved.";
  }
  return "The " + nameOf(stored) + " theme is no longer available, so your store is shown with " + shown + ". Choose a theme below.";
}

/** Reads GET /api/proxy/themes. Null when the answer is not what the page expects. */
export function readThemeList(body: unknown): ThemeCardData[] | null {
  const list = (body as { themes?: unknown } | null)?.themes;
  if (!Array.isArray(list)) return null;
  return list
    .filter((entry): entry is Record<string, unknown> => typeof (entry as { slug?: unknown })?.slug === "string")
    .map((entry) => ({
      slug: entry.slug as string,
      name: typeof entry.name === "string" ? entry.name : (entry.slug as string),
      connected: entry.connected !== false,
      bestFor: (entry.bestFor as ThemeCardData["bestFor"]) ?? null,
      supportsCardCheckout: entry.supportsCardCheckout === true,
      isDefaultForNewStores: entry.isDefaultForNewStores === true,
    }));
}
