import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { SETTINGS_GLOBAL_TYPE } from '@/lib/admin-commission';
import { THEME_FIELD, THEME_NOT_RECORDED, THEME_NOT_UNDONE, nextTheme, parseThemeUpdate, readStoredTheme, themeEditorName, themeRevert, themeSteps } from '@/lib/admin-platform-theme';
import { authorizeAdmin, NO_STORE, requirePolicy } from '@/lib/admin-session';
import { NOT_SET_UP_MESSAGE } from '@/lib/admin-settings';
import type { Doc } from '@/lib/admin-stores';
import { adminCan, assertCan, PlatformSettingsModel } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function findSettings(): Promise<Doc> {
  const found = (await PlatformSettingsModel.findOne({ globalType: SETTINGS_GLOBAL_TYPE } as never).select(THEME_FIELD).lean()) as unknown as Doc | null;
  if (!found) throw new AdminHttpError(404, NOT_SET_UP_MESSAGE);
  return found;
}

async function view(raw: unknown, admin: { adminLevel: string }): Promise<Response> {
  const stored = readStoredTheme(raw);
  return Response.json(
    {
      theme: stored.theme,
      isDefault: stored.isDefault,
      canEdit: adminCan(admin.adminLevel, 'settings.appearance.write'),
      updatedAt: stored.updatedAt,
      updatedBy: await themeEditorName(stored.updatedBy),
    },
    { status: 200, headers: NO_STORE },
  );
}

/** GET /api/admin/platform-theme (Sprint 15a). The platform's default theme, who set it, and whether this admin may change it. */
export async function GET(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'settings.read');
    requirePolicy(() => assertCan('admin', 'read', 'platformSettings'));
    const found = await findSettings();
    return await view(found[THEME_FIELD], admin);
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * PUT /api/admin/platform-theme. Owner level only (settings.appearance.write; no other level has it). Body: { theme, reason? }. The theme must be one of the
 * ids in @markaz/design-tokens (422 otherwise). Audited with the theme before and after; if the audit entry cannot be written the theme is put back and the call fails.
 *
 *   200 the new view   400 JSON   403 not an owner   404 settings not set up   422 not a known theme
 */
export async function PUT(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'settings.appearance.write');
    requirePolicy(() => assertCan('admin', 'update', 'platformSettings', [THEME_FIELD]));

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AdminHttpError(400, 'Body must be JSON');
    }
    const parsed = parseThemeUpdate(raw);
    if (!parsed.ok) return Response.json({ error: 'Invalid request', issues: parsed.issues }, { status: 422, headers: NO_STORE });

    const found = await findSettings();
    const id = String(found._id);
    const previous = found[THEME_FIELD];
    const before = readStoredTheme(previous);
    if (before.theme === parsed.theme && !before.isDefault) return await view(previous, admin);

    const next = nextTheme(parsed.theme, admin.userId, new Date());
    const applied = (await PlatformSettingsModel.findOneAndUpdate({ _id: id } as never, { $set: { [THEME_FIELD]: next } } as never, { new: true })
      .select(THEME_FIELD)
      .lean()) as unknown as Doc | null;
    if (!applied) throw new AdminHttpError(404, NOT_SET_UP_MESSAGE);

    try {
      await themeSteps.audit('platform_theme.update', 'platformSettings', id, admin.userId, { reason: parsed.reason, before: before.theme, after: parsed.theme });
    } catch (err) {
      const reverted = await PlatformSettingsModel.updateOne({ _id: id } as never, themeRevert(previous) as never).then(
        (r) => r.matchedCount === 1,
        () => false,
      );
      console.error('platform theme update rolled back:', err instanceof Error ? err.message : 'unknown error');
      throw new AdminHttpError(500, reverted ? THEME_NOT_RECORDED : THEME_NOT_UNDONE);
    }

    return await view(applied[THEME_FIELD], admin);
  } catch (err) {
    return errorResponse(err);
  }
}
