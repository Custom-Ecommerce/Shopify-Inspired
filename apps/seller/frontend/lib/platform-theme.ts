import "server-only";

import { cookies } from "next/headers";
import {
  DEFAULT_FONT_ID, DEFAULT_THEME_ID, FONT_COOKIE, MOTION_COOKIE, THEME_COOKIE, isFontId, isThemeId, parseMotionCookie, resolveFont, themeHtmlAttributes, type FontId,
  type MotionChoice, type ThemeId,
} from "@markaz/design-tokens";

/** Cache tag of the platform appearance read. A change by an admin is picked up within the TTL (the backend and this read both keep it a minute). */
export const PLATFORM_THEME_TAG = "platform-theme";
const READ_TIMEOUT_MS = 1500;

export interface PlatformAppearance {
  theme: ThemeId;
  font: FontId;
}

/**
 * Sprint 15a (phase 5: and the font pairing): the platform's default look, from the public endpoint of the seller backend (a cached read, one minute). Any
 * failure (the backend is down, slow, rate limited or answers something odd) is the default: this never throws and never delays a page by more than the timeout.
 */
export async function loadPlatformAppearance(): Promise<PlatformAppearance> {
  const fallback: PlatformAppearance = { theme: DEFAULT_THEME_ID, font: DEFAULT_FONT_ID };
  try {
    const base = (process.env.SELLER_BACKEND_API_URL || "http://localhost:4001").replace(/\/+$/, "");
    const response = await fetch(base + "/api/storefront/v1/platform-theme", {
      headers: { accept: "application/json" },
      next: { revalidate: 60, tags: [PLATFORM_THEME_TAG] },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!response.ok) return fallback;
    const body = (await response.json()) as { data?: { theme?: unknown; font?: unknown } };
    return {
      theme: isThemeId(body?.data?.theme) ? body.data.theme : DEFAULT_THEME_ID,
      font: isFontId(body?.data?.font) ? body.data.font : DEFAULT_FONT_ID,
    };
  } catch {
    return fallback;
  }
}

export interface HtmlAppearance {
  theme: ThemeId;
  dark: boolean;
  font: FontId;
  /** The user's own "Reduced" or "Full"; null follows the device. */
  motion: MotionChoice | null;
  /** The platform's defaults, so "Use platform default" can switch at once. */
  platform: PlatformAppearance;
}

/** What <html> gets: data-theme and data-font (user cookie > platform default > amber-minimal / classic), the platform's own, and the dark class for an explicit dark choice. */
export async function resolveHtmlTheme(): Promise<HtmlAppearance> {
  const jar = await cookies();
  const platform = await loadPlatformAppearance();
  const attrs = themeHtmlAttributes({ cookie: jar.get(THEME_COOKIE)?.value, platform: platform.theme });
  const font = resolveFont({ cookie: jar.get(FONT_COOKIE)?.value, platform: platform.font });
  const motion = parseMotionCookie(jar.get(MOTION_COOKIE)?.value);
  return { theme: attrs["data-theme"], dark: attrs.darkClass, font, motion, platform };
}
