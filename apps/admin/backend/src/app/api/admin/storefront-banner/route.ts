import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import {
  BANNER_CONFLICT_MESSAGE,
  BANNER_NOT_RECORDED,
  BANNER_NOT_UNDONE,
  BANNER_UNKNOWN_PLAN,
  adminName,
  bannerEditor,
  bannerFilter,
  bannerPlans,
  bannerReach,
  bannerRevert,
  bannerSchema,
  bannerState,
  bannerSteps,
  changedBannerFields,
  nextBanner,
  readBanner,
} from '@/lib/admin-banner';
import { SETTINGS_GLOBAL_TYPE } from '@/lib/admin-commission';
import { authorizeAdmin, NO_STORE, requirePolicy } from '@/lib/admin-session';
import { NOT_SET_UP_MESSAGE } from '@/lib/admin-settings';
import type { Doc } from '@/lib/admin-stores';
import { adminCan, assertCan, PlatformSettingsModel } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FIELD = 'storefrontBanner';

function settingsFilter(): never {
  return { globalType: SETTINGS_GLOBAL_TYPE } as never;
}

async function findSettings(): Promise<Doc> {
  const found = (await PlatformSettingsModel.findOne(settingsFilter()).select(FIELD).lean()) as unknown as Doc | null;
  if (!found) throw new AdminHttpError(404, NOT_SET_UP_MESSAGE);
  return found;
}

/** The page's one answer: the banner, where it stands, whom it would reach, the plans to choose from, and who changed it last. */
async function view(raw: unknown, admin: { userId: string; adminLevel: string }): Promise<Response> {
  const banner = readBanner(raw);
  const editor = bannerEditor(raw);
  const [reach, plans, updatedBy] = await Promise.all([bannerReach(admin.userId), bannerPlans(), adminName(editor.updatedBy)]);
  return Response.json(
    {
      banner,
      state: bannerState(banner, new Date()),
      reach,
      plans,
      canEdit: adminCan(admin.adminLevel, 'platform_banner.write'),
      updatedAt: editor.updatedAt,
      updatedBy,
    },
    { status: 200, headers: NO_STORE },
  );
}

/**
 * GET /api/admin/storefront-banner (S11-B9c, D-132). The platform's announcement bar as stored (a platform that never saved one answers the default:
 * switched off), its state now, the number of live stores it can reach and whether this admin may change it.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'settings.read');
    requirePolicy(() => assertCan('admin', 'read', 'platformSettings'));
    const found = await findSettings();
    return await view(found[FIELD], admin);
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * PUT /api/admin/storefront-banner. Owner level only (platform_banner.write; no other level has it). Replaces the whole banner. The body carries the
 * revision it was loaded at (a clash is 409) and a reason (missing or blank is 400, nothing read or written). The write is conditional on that revision
 * and adds one to the revision (the version only when what a shopper sees changes). It is audited with the banner before and after; if the audit entry cannot be written the banner is put back and the call fails.
 *
 *   200 the new view   400 reason or JSON   403 not an owner   404 settings not set up   409 changed meanwhile   422 a field is wrong
 */
export async function PUT(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'platform_banner.write');
    requirePolicy(() => assertCan('admin', 'update', 'platformSettings', [FIELD]));

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AdminHttpError(400, 'Body must be JSON');
    }
    const parsed = bannerSchema.safeParse(raw);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({ path: issue.path.map(String).join('.') || 'body', message: issue.message }));
      const reasonOnly = issues.every((issue) => issue.path === 'reason');
      return Response.json({ error: reasonOnly ? issues[0]!.message : 'Invalid request', issues }, { status: reasonOnly ? 400 : 422, headers: NO_STORE });
    }
    const update = parsed.data;

    const found = await findSettings();
    const id = String(found._id);
    const previous = found[FIELD];
    const before = readBanner(previous);
    if (update.revision !== before.revision) throw new AdminHttpError(409, BANNER_CONFLICT_MESSAGE);

    const changed = changedBannerFields(before, update);
    if (changed.length === 0) return await view(previous, admin);

    if (changed.includes('audience') && update.audience.mode === 'plans') {
      const known = new Set((await bannerPlans()).map((plan) => plan.key));
      if (update.audience.planKeys.some((key) => !known.has(key))) {
        return Response.json({ error: 'Invalid request', issues: [{ path: 'audience', message: BANNER_UNKNOWN_PLAN }] }, { status: 422, headers: NO_STORE });
      }
    }

    const next = nextBanner(before, update, admin.userId, new Date());
    const applied = (await PlatformSettingsModel.findOneAndUpdate(bannerFilter(id, before.revision) as never, { $set: { [FIELD]: next } } as never, { new: true })
      .select(FIELD)
      .lean()) as unknown as Doc | null;
    if (!applied) throw new AdminHttpError(409, BANNER_CONFLICT_MESSAGE);
    const after = readBanner(applied[FIELD]);

    try {
      await bannerSteps.audit('platform_banner.update', 'platformSettings', id, admin.userId, { reason: update.reason, changed, before, after });
    } catch (err) {
      const reverted = await PlatformSettingsModel.updateOne(bannerFilter(id, after.revision) as never, bannerRevert(previous) as never).then(
        (r) => r.matchedCount === 1,
        () => false,
      );
      console.error('platform banner update rolled back:', err instanceof Error ? err.message : 'unknown error');
      throw new AdminHttpError(500, reverted ? BANNER_NOT_RECORDED : BANNER_NOT_UNDONE);
    }

    return await view(applied[FIELD], admin);
  } catch (err) {
    return errorResponse(err);
  }
}
