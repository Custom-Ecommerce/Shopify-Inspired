import { DEFAULT_THEME_ID, isThemeId, type ThemeId } from '@markaz/design-tokens';
import { PLATFORM_SETTINGS_GLOBAL_TYPE, PlatformSettingsModel } from '@/lib/services';

/**
 * Sprint 15a: the platform's default theme (platform.theme in the platform settings document, written by the admin backend) as the seller portal, the
 * admin console and the marketing site read it. Fail safe: anything that cannot be read, or is not one of the ids in @markaz/design-tokens, is the
 * default theme, never an error, so a page always renders.
 */

/** The database gives up after this long: a page never waits for a colour. */
const READ_MAX_MS = 1000;

export async function platformTheme(): Promise<ThemeId> {
  try {
    const row = (await PlatformSettingsModel.findOne({ globalType: PLATFORM_SETTINGS_GLOBAL_TYPE } as never)
      .select('platform')
      .maxTimeMS(READ_MAX_MS)
      .lean()) as unknown as { platform?: { theme?: unknown } } | null;
    const theme = row?.platform?.theme;
    return isThemeId(theme) ? theme : DEFAULT_THEME_ID;
  } catch (err) {
    console.error('[seller-backend] the platform theme could not be read', { message: err instanceof Error ? err.message : 'unknown' });
    return DEFAULT_THEME_ID;
  }
}
