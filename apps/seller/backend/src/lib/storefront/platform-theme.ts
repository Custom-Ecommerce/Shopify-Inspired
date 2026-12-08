import { DEFAULT_FONT_ID, DEFAULT_THEME_ID, isFontId, isThemeId, type FontId, type ThemeId } from '@markaz/design-tokens';
import { PLATFORM_SETTINGS_GLOBAL_TYPE, PlatformSettingsModel } from '@/lib/services';

/**
 * Sprint 15a (phase 5: and the font pairing): the platform's default look (platform.theme and platformFont.font in the platform settings document, written by
 * the admin backend) as the seller portal, the admin console and the marketing site read it. Fail safe: anything that cannot be read, or is not one of the ids
 * in @markaz/design-tokens, is the default, never an error, so a page always renders.
 */

/** The database gives up after this long: a page never waits for a colour or a font. */
const READ_MAX_MS = 1000;

export async function platformAppearance(): Promise<{ theme: ThemeId; font: FontId }> {
  try {
    const row = (await PlatformSettingsModel.findOne({ globalType: PLATFORM_SETTINGS_GLOBAL_TYPE } as never)
      .select('platform platformFont')
      .maxTimeMS(READ_MAX_MS)
      .lean()) as unknown as { platform?: { theme?: unknown }; platformFont?: { font?: unknown } } | null;
    const theme = row?.platform?.theme;
    const font = row?.platformFont?.font;
    return { theme: isThemeId(theme) ? theme : DEFAULT_THEME_ID, font: isFontId(font) ? font : DEFAULT_FONT_ID };
  } catch (err) {
    console.error('[seller-backend] the platform theme could not be read', { message: err instanceof Error ? err.message : 'unknown' });
    return { theme: DEFAULT_THEME_ID, font: DEFAULT_FONT_ID };
  }
}
