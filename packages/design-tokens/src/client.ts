import {
  DEFAULT_FONT_ID, DEFAULT_THEME_ID, FONT_COOKIE, MOTION_COOKIE, THEME_COOKIE, fontCookieAssignment, fontCookieRemoval, isFontId, isThemeId, motionCookieAssignment,
  motionCookieRemoval, parseFontCookie, parseMotionCookie, parseThemeCookie, themeCookieAssignment, themeCookieRemoval, type ColorMode, type FontId, type MotionChoice,
  type ThemeChoice, type ThemeId,
} from './index';

/**
 * Browser side of the theme menu (the portal's and the console's user menu). A choice is written to the cookie `mz-theme` ("<theme>.<mode>") so the SERVER
 * renders the next page already in it, and <html data-theme> is changed at once so the page you are on changes without a reload.
 * Light, dark and system are next-themes' job in the app; this only keeps the cookie in step so the server can write the `dark` class too.
 */

function readCookie(): ThemeChoice {
  if (typeof document === 'undefined') return { theme: null, mode: null };
  const hit = document.cookie.split('; ').find((part) => part.startsWith(THEME_COOKIE + '='));
  return parseThemeCookie(hit === undefined ? null : hit.slice(THEME_COOKIE.length + 1));
}

function write(choice: ThemeChoice): void {
  document.cookie = themeCookieAssignment(choice, location.protocol === 'https:');
}

/** The user's own saved choice (null parts: not chosen, so the platform default applies). */
export function savedThemeChoice(): ThemeChoice {
  return readCookie();
}

/** Picks one of the four themes for this user: <html data-theme> now, the cookie for every next page. */
export function chooseTheme(theme: ThemeId): void {
  document.documentElement.setAttribute('data-theme', theme);
  write({ theme, mode: readCookie().mode });
}

/** Keeps light/dark/system in the cookie. The theme part stays as it was (still unset when the user never picked one, so a later platform change still reaches them). */
export function rememberMode(mode: ColorMode): void {
  write({ theme: readCookie().theme, mode });
}

/** The platform's default theme, as the server put it on <html data-platform-theme> (the portal and the console do; amber-minimal when it is missing). */
export function platformDefaultTheme(): ThemeId {
  const value = document.documentElement.getAttribute('data-platform-theme');
  return isThemeId(value) ? value : DEFAULT_THEME_ID;
}

/** "Use platform default": removes the user's own choice (the cookie) and shows the platform default at once. Returns the theme now shown. */
export function clearThemeChoice(): ThemeId {
  document.cookie = themeCookieRemoval(location.protocol === 'https:');
  const theme = platformDefaultTheme();
  document.documentElement.setAttribute('data-theme', theme);
  return theme;
}

/** The user's own saved font pairing, or null when they follow the platform default. */
export function savedFontChoice(): FontId | null {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie.split('; ').find((part) => part.startsWith(FONT_COOKIE + '='));
  return parseFontCookie(hit === undefined ? null : hit.slice(FONT_COOKIE.length + 1));
}

/** Picks one of the five font pairings for this user: <html data-font> now, the cookie for every next page. */
export function chooseFont(font: FontId): void {
  document.documentElement.setAttribute('data-font', font);
  document.cookie = fontCookieAssignment(font, location.protocol === 'https:');
}

/** The platform's default pairing, as the server put it on <html data-platform-font> (classic when it is missing). */
export function platformDefaultFont(): FontId {
  const value = document.documentElement.getAttribute('data-platform-font');
  return isFontId(value) ? value : DEFAULT_FONT_ID;
}

/** "Use platform default": removes the user's own pairing and shows the platform's at once. Returns the pairing now shown. */
export function clearFontChoice(): FontId {
  document.cookie = fontCookieRemoval(location.protocol === 'https:');
  const font = platformDefaultFont();
  document.documentElement.setAttribute('data-font', font);
  return font;
}

/** The user's own motion choice, or null when the device setting decides ("Follow system"). */
export function savedMotionChoice(): MotionChoice | null {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie.split('; ').find((part) => part.startsWith(MOTION_COOKIE + '='));
  return parseMotionCookie(hit === undefined ? null : hit.slice(MOTION_COOKIE.length + 1));
}

/** "Reduced" or "Full" for this user: <html data-motion> now, the cookie for every next page. */
export function chooseMotion(choice: MotionChoice): void {
  document.documentElement.setAttribute('data-motion', choice);
  document.cookie = motionCookieAssignment(choice, location.protocol === 'https:');
}

/** "Follow system": no cookie and no attribute, so prefers-reduced-motion decides again. */
export function clearMotionChoice(): void {
  document.cookie = motionCookieRemoval(location.protocol === 'https:');
  document.documentElement.removeAttribute('data-motion');
}
