import { DEFAULT_THEME_ID, THEME_COOKIE, isThemeId, parseThemeCookie, themeCookieAssignment, themeCookieRemoval, type ColorMode, type ThemeChoice, type ThemeId } from './index';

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
