import "server-only";

import { cookies } from "next/headers";
import { DEFAULT_THEME_ID, THEME_COOKIE, isThemeId, themeHtmlAttributes, type ThemeId } from "@markaz/design-tokens";

/** Cache tag of the platform theme read. A change by an admin is picked up within the TTL (the backend and this read both keep it a minute). */
export const PLATFORM_THEME_TAG = "platform-theme";
const READ_TIMEOUT_MS = 1500;

/**
 * Sprint 15a: the platform's default theme, from the public endpoint of the seller backend (a cached read, one minute). Any failure (the backend is down,
 * slow, rate limited or answers something odd) is the default theme: this never throws and never delays a page by more than the timeout.
 */
export async function loadPlatformTheme(): Promise<ThemeId> {
  try {
    const base = (process.env.SELLER_BACKEND_API_URL || "http://localhost:4001").replace(/\/+$/, "");
    const response = await fetch(base + "/api/storefront/v1/platform-theme", {
      headers: { accept: "application/json" },
      next: { revalidate: 60, tags: [PLATFORM_THEME_TAG] },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!response.ok) return DEFAULT_THEME_ID;
    const body = (await response.json()) as { data?: { theme?: unknown } };
    return isThemeId(body?.data?.theme) ? body.data.theme : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

/** What <html> gets: data-theme (user cookie > platform default > amber-minimal), data-platform-theme (the platform default, so "Use platform default" can switch at once) and the dark class for an explicit dark choice. */
export async function resolveHtmlTheme(): Promise<{ theme: ThemeId; dark: boolean; platform: ThemeId }> {
  const jar = await cookies();
  const cookie = jar.get(THEME_COOKIE)?.value;
  const platform = await loadPlatformTheme();
  const attrs = themeHtmlAttributes({ cookie, platform });
  return { theme: attrs["data-theme"], dark: attrs.darkClass, platform };
}
