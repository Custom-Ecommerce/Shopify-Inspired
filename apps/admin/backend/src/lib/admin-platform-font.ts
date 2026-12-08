import { DEFAULT_FONT_ID, FONT_IDS, isFontId, type FontId } from '@markaz/design-tokens';
import type { Doc } from '@/lib/admin-stores';
import { writeAuditLog } from '@/lib/workspace';

/**
 * Sprint 15 phase 5: the platform font pairing (platformFont.font in the platform settings document). Which of the five pairings in @markaz/design-tokens the
 * seller portal, the admin console and the marketing site use by default. A user's own choice (cookie mz-font) still wins in the browser.
 *
 * The id is checked against the whitelist before every write; a stored value that is not on it reads as the default.
 */

export const FONT_FIELD = 'platformFont';
export const FONT_NOT_RECORDED = 'The change could not be recorded and was not applied';
export const FONT_NOT_UNDONE = 'The font could not be recorded, and the change could not be put back. Check the font before doing anything else.';

/** Test seam: the audit write. */
export const fontSteps = { audit: writeAuditLog };

/** The stored object read safely: any shape, never throws. */
export function readStoredFont(raw: unknown): { font: FontId; isDefault: boolean; updatedBy: string | null; updatedAt: string | null } {
  const stored = (typeof raw === 'object' && raw !== null ? raw : {}) as Doc;
  const font = isFontId(stored.font) ? stored.font : null;
  return {
    font: font ?? DEFAULT_FONT_ID,
    isDefault: font === null,
    updatedBy: typeof stored.updatedBy === 'string' && /^[0-9a-fA-F]{24}$/.test(stored.updatedBy) ? stored.updatedBy : null,
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : null,
  };
}

/** Checks the request body. A pairing that is not one of the five is a field error (422), never stored. */
export function parseFontUpdate(raw: unknown): { ok: true; font: FontId; reason: string | null } | { ok: false; issues: Array<{ path: string; message: string }> } {
  const body = (typeof raw === 'object' && raw !== null ? raw : {}) as Doc;
  const issues: Array<{ path: string; message: string }> = [];
  if (!isFontId(body.font)) issues.push({ path: 'font', message: 'Choose one of: ' + FONT_IDS.join(', ') });
  let reason: string | null = null;
  if (body.reason !== undefined && body.reason !== null) {
    if (typeof body.reason !== 'string' || body.reason.length > 300) issues.push({ path: 'reason', message: 'The reason must be text of at most 300 characters' });
    else reason = body.reason.trim() === '' ? null : body.reason.trim();
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, font: body.font as FontId, reason };
}

/** What a save writes. */
export function nextFont(font: FontId, adminId: string, now: Date): Doc {
  return { font, updatedBy: adminId, updatedAt: now.toISOString() };
}

/** Puts the stored value back as it was (or removes it). */
export function fontRevert(previous: unknown): Doc {
  return previous === undefined || previous === null ? { $unset: { [FONT_FIELD]: 1 } } : { $set: { [FONT_FIELD]: previous } };
}
