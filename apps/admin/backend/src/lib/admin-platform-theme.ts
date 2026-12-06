import { DEFAULT_THEME_ID, THEME_IDS, isThemeId, type ThemeId } from '@markaz/design-tokens';
import type { Doc } from '@/lib/admin-stores';
import { User, writeAuditLog } from '@/lib/workspace';

/**
 * Sprint 15a: the platform theme (platform.theme in the platform settings document). Which of the four themes in @markaz/design-tokens the seller portal,
 * the admin console and the marketing site use by default. A user's own choice (cookie) still wins in the browser.
 *
 * The id is checked against the whitelist before every write; a stored value that is not on it (a theme removed later) reads as the default.
 */

export const THEME_FIELD = 'platform';
export const THEME_NOT_RECORDED = 'The change could not be recorded and was not applied';
export const THEME_NOT_UNDONE = 'The theme could not be recorded, and the change could not be put back. Check the theme before doing anything else.';

/** Test seam: the audit write. */
export const themeSteps = { audit: writeAuditLog };

export interface ThemeView {
  theme: ThemeId;
  /** True when nobody has saved a theme yet (the default applies). */
  isDefault: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

/** The stored object read safely: any shape, never throws. */
export function readStoredTheme(raw: unknown): { theme: ThemeId; isDefault: boolean; updatedBy: string | null; updatedAt: string | null } {
  const stored = (typeof raw === 'object' && raw !== null ? raw : {}) as Doc;
  const theme = isThemeId(stored.theme) ? stored.theme : null;
  return {
    theme: theme ?? DEFAULT_THEME_ID,
    isDefault: theme === null,
    updatedBy: typeof stored.updatedBy === 'string' && /^[0-9a-fA-F]{24}$/.test(stored.updatedBy) ? stored.updatedBy : null,
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : null,
  };
}

/** Checks the request body. A theme that is not one of the four is a field error (422), never stored. */
export function parseThemeUpdate(raw: unknown): { ok: true; theme: ThemeId; reason: string | null } | { ok: false; issues: Array<{ path: string; message: string }> } {
  const body = (typeof raw === 'object' && raw !== null ? raw : {}) as Doc;
  const issues: Array<{ path: string; message: string }> = [];
  if (!isThemeId(body.theme)) issues.push({ path: 'theme', message: 'Choose one of: ' + THEME_IDS.join(', ') });
  let reason: string | null = null;
  if (body.reason !== undefined && body.reason !== null) {
    if (typeof body.reason !== 'string' || body.reason.length > 300) issues.push({ path: 'reason', message: 'The reason must be text of at most 300 characters' });
    else reason = body.reason.trim() === '' ? null : body.reason.trim();
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, theme: body.theme as ThemeId, reason };
}

/** What a save writes. */
export function nextTheme(theme: ThemeId, adminId: string, now: Date): Doc {
  return { theme, updatedBy: adminId, updatedAt: now.toISOString() };
}

/** Puts the stored value back as it was (or removes it). */
export function themeRevert(previous: unknown): Doc {
  return previous === undefined || previous === null ? { $unset: { [THEME_FIELD]: 1 } } : { $set: { [THEME_FIELD]: previous } };
}

/** The admin's name (or email) for "last changed by"; null when it cannot be read. Never throws. */
export async function themeEditorName(adminId: string | null): Promise<string | null> {
  if (adminId === null) return null;
  try {
    const row = (await User.findById(adminId).select('name email').lean()) as unknown as { name?: unknown; email?: unknown } | null;
    if (typeof row?.name === 'string' && row.name !== '') return row.name;
    return typeof row?.email === 'string' ? row.email : null;
  } catch {
    return null;
  }
}
