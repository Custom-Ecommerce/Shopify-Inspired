import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { SETTINGS_GLOBAL_TYPE } from '@/lib/admin-commission';
import { FONT_FIELD, FONT_NOT_RECORDED, FONT_NOT_UNDONE, fontRevert, fontSteps, nextFont, parseFontUpdate, readStoredFont } from '@/lib/admin-platform-font';
import { themeEditorName } from '@/lib/admin-platform-theme';
import { authorizeAdmin, NO_STORE, requirePolicy } from '@/lib/admin-session';
import { NOT_SET_UP_MESSAGE } from '@/lib/admin-settings';
import type { Doc } from '@/lib/admin-stores';
import { adminCan, assertCan, PlatformSettingsModel } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function findSettings(): Promise<Doc> {
  const found = (await PlatformSettingsModel.findOne({ globalType: SETTINGS_GLOBAL_TYPE } as never).select(FONT_FIELD).lean()) as unknown as Doc | null;
  if (!found) throw new AdminHttpError(404, NOT_SET_UP_MESSAGE);
  return found;
}

async function view(raw: unknown, admin: { adminLevel: string }): Promise<Response> {
  const stored = readStoredFont(raw);
  return Response.json(
    {
      font: stored.font,
      isDefault: stored.isDefault,
      canEdit: adminCan(admin.adminLevel, 'settings.appearance.write'),
      updatedAt: stored.updatedAt,
      updatedBy: await themeEditorName(stored.updatedBy),
    },
    { status: 200, headers: NO_STORE },
  );
}

/** GET /api/admin/platform-font (Sprint 15 phase 5). The platform's default font pairing, who set it, and whether this admin may change it. */
export async function GET(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'settings.read');
    requirePolicy(() => assertCan('admin', 'read', 'platformSettings'));
    const found = await findSettings();
    return await view(found[FONT_FIELD], admin);
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * PUT /api/admin/platform-font. Owner level only (settings.appearance.write, the same as the theme). Body: { font, reason? }. The pairing must be one of the ids
 * in @markaz/design-tokens (422 otherwise). Audited with the pairing before and after; if the audit entry cannot be written it is put back and the call fails.
 *
 *   200 the new view   400 JSON   403 not an owner   404 settings not set up   422 not a known pairing
 */
export async function PUT(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'settings.appearance.write');
    requirePolicy(() => assertCan('admin', 'update', 'platformSettings', [FONT_FIELD]));

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AdminHttpError(400, 'Body must be JSON');
    }
    const parsed = parseFontUpdate(raw);
    if (!parsed.ok) return Response.json({ error: 'Invalid request', issues: parsed.issues }, { status: 422, headers: NO_STORE });

    const found = await findSettings();
    const id = String(found._id);
    const previous = found[FONT_FIELD];
    const before = readStoredFont(previous);
    if (before.font === parsed.font && !before.isDefault) return await view(previous, admin);

    const next = nextFont(parsed.font, admin.userId, new Date());
    const applied = (await PlatformSettingsModel.findOneAndUpdate({ _id: id } as never, { $set: { [FONT_FIELD]: next } } as never, { new: true })
      .select(FONT_FIELD)
      .lean()) as unknown as Doc | null;
    if (!applied) throw new AdminHttpError(404, NOT_SET_UP_MESSAGE);

    try {
      await fontSteps.audit('platform_font.update', 'platformSettings', id, admin.userId, { reason: parsed.reason, before: before.font, after: parsed.font });
    } catch (err) {
      const reverted = await PlatformSettingsModel.updateOne({ _id: id } as never, fontRevert(previous) as never).then(
        (r) => r.matchedCount === 1,
        () => false,
      );
      console.error('platform font update rolled back:', err instanceof Error ? err.message : 'unknown error');
      throw new AdminHttpError(500, reverted ? FONT_NOT_RECORDED : FONT_NOT_UNDONE);
    }

    return await view(applied[FONT_FIELD], admin);
  } catch (err) {
    return errorResponse(err);
  }
}
