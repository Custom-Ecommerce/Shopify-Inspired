import * as contractsNs from '@markaz/contracts';
import { unwrapCjs } from '@/lib/cjs';
import type { Doc } from '@/lib/admin-stores';
import { readSellerPlans } from '@/lib/seller-moderation-client';
import { Store, SubscriptionPlanModel, User, writeAuditLog } from '@/lib/workspace';

/**
 * S11-B9c (D-132): what the admin banner route needs besides the request: the stored document read safely, the change set, the compare-and-set filter,
 * the plans an audience can be made of and how many live stores it takes. The rules of the banner itself are in @markaz/contracts (platform-banner.ts).
 */

const contracts = unwrapCjs(contractsNs) as typeof contractsNs;

type Banner = contractsNs.PlatformBanner;
type Update = contractsNs.PlatformBannerUpdate;
type Reach = contractsNs.PlatformBannerReach;

export const BANNER_CONFLICT_MESSAGE = 'The banner was changed by someone else. Reload and try again.';
export const BANNER_NOT_RECORDED = 'The change could not be recorded and was not applied';
export const BANNER_NOT_UNDONE = 'The banner could not be recorded, and the change could not be put back. Check the banner before doing anything else.';
export const BANNER_UNKNOWN_PLAN = 'That plan does not exist';

/** Test seams: the audit write and the signed question to the seller backend. */
export const bannerSteps = {
  audit: writeAuditLog,
  sellerPlans: readSellerPlans,
};

/** The most sellers the plan count asks about (100 per signed call). Above it the console says the count by plan is not available. */
export const BANNER_REACH_SELLER_CAP = 2000;
const SELLER_BATCH = 100;
/** All the plan questions together may take this long. The console's proxy gives up after 10 seconds, and a save must never fail over a hint. */
export const BANNER_REACH_DEADLINE_MS = 4000;

function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('the seller backend did not answer in time')), Math.max(0, ms));
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** The banner's own fields, in one order, so two banners can be compared and an audit entry reads the same every time. */
const BANNER_FIELDS = ['enabled', 'textEn', 'textUr', 'linkUrl', 'buttonEn', 'buttonUr', 'style', 'scroll', 'startsAt', 'endsAt', 'audience', 'dismissible'] as const;
type BannerField = (typeof BANNER_FIELDS)[number];

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The fields a save would change. A save that changes none writes nothing, so a shopper who closed the bar does not see it again. */
export function changedBannerFields(before: Banner, update: Update): BannerField[] {
  const audience = { mode: before.audience.mode, planKeys: [...before.audience.planKeys].sort() };
  return BANNER_FIELDS.filter((field) => !same(field === 'audience' ? audience : before[field], update[field]));
}

/**
 * The object to store: the fields as validated, the counters, and who saved it when. The revision rises on every save; the version only when what a
 * shopper sees changes, so a closed bar does not return for a new date, audience, close option or switch. The reason goes to the audit entry only.
 */
export function nextBanner(before: Banner, update: Update, adminId: string, now: Date): Doc {
  const next: Doc = {};
  for (const field of BANNER_FIELDS) next[field] = update[field];
  const visible: readonly string[] = contracts.PLATFORM_BANNER_VISIBLE_FIELDS;
  const seen = changedBannerFields(before, update).some((field) => visible.includes(field));
  next.version = seen ? before.version + 1 : before.version;
  next.revision = before.revision + 1;
  next.updatedBy = adminId;
  next.updatedAt = now.toISOString();
  return next;
}

/** The write applies only while the stored banner is still at the revision that was read. A document that never had a banner matches revision 0. */
export function bannerFilter(id: string, revision: number): Doc {
  return { _id: id, 'storefrontBanner.revision': revision === 0 ? { $in: [0, null] } : revision };
}

/** Puts the stored banner back as it was (or removes it, if the document had none). */
export function bannerRevert(previous: unknown): Doc {
  return previous === undefined || previous === null ? { $unset: { storefrontBanner: 1 } } : { $set: { storefrontBanner: previous } };
}

/** Who saved the banner last and when, from the stored object. */
export function bannerEditor(raw: unknown): { updatedBy: string | null; updatedAt: string | null } {
  const stored = (typeof raw === 'object' && raw !== null ? raw : {}) as Doc;
  return {
    updatedBy: typeof stored.updatedBy === 'string' && /^[0-9a-fA-F]{24}$/.test(stored.updatedBy) ? stored.updatedBy : null,
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : null,
  };
}

/** The admin's name (or email) for "last changed by"; null when it cannot be read. Never throws. */
export async function adminName(adminId: string | null): Promise<string | null> {
  if (adminId === null) return null;
  try {
    const row = (await User.findById(adminId).select('name email').lean()) as unknown as { name?: unknown; email?: unknown } | null;
    if (typeof row?.name === 'string' && row.name !== '') return row.name;
    return typeof row?.email === 'string' ? row.email : null;
  } catch {
    return null;
  }
}

/** The plans an audience can name: the plans that are not archived, Free first. Free is always offered (a seller with no subscription is on it). */
export async function bannerPlans(): Promise<Array<{ key: string; name: string }>> {
  const rows = (await SubscriptionPlanModel.find({ archivedAt: null } as never)
    .select('key name sortOrder')
    .sort({ sortOrder: 1, name: 1 })
    .lean()) as unknown as Array<{ key?: unknown; name?: unknown }>;
  const plans = rows
    .filter((row): row is { key: string; name?: unknown } => typeof row.key === 'string' && row.key !== '')
    .map((row) => ({ key: row.key, name: typeof row.name === 'string' && row.name !== '' ? row.name : row.key }));
  if (!plans.some((plan) => plan.key === 'free')) plans.unshift({ key: 'free', name: 'Free' });
  return plans;
}

/**
 * How many LIVE stores there are, and how many each plan has (by the owner's effective plan, asked of the seller backend, which is the one place that
 * works plans out). A failure to count by plan is not a failure of the page: byPlan is null and the console says so.
 */
export async function bannerReach(adminId: string): Promise<Reach> {
  const rows = (await Store.find({ status: 'active' } as never)
    .select('owner')
    .lean()) as unknown as Array<{ owner?: unknown }>;
  const stores = rows.length;
  const perOwner = new Map<string, number>();
  for (const row of rows) {
    const owner = row.owner === undefined || row.owner === null ? '' : String(row.owner);
    if (/^[0-9a-fA-F]{24}$/.test(owner)) perOwner.set(owner, (perOwner.get(owner) ?? 0) + 1);
  }
  const owners = [...perOwner.keys()];
  if (owners.length > BANNER_REACH_SELLER_CAP) return { stores, byPlan: null };

  const byPlan: Record<string, number> = {};
  const deadline = Date.now() + BANNER_REACH_DEADLINE_MS;
  try {
    for (let from = 0; from < owners.length; from += SELLER_BATCH) {
      const answer = await within(bannerSteps.sellerPlans(adminId, { sellerIds: owners.slice(from, from + SELLER_BATCH) }), deadline - Date.now());
      for (const seller of answer.plans) byPlan[seller.plan.key] = (byPlan[seller.plan.key] ?? 0) + (perOwner.get(seller.sellerId) ?? 0);
    }
  } catch (err) {
    console.error('platform banner: the stores could not be counted by plan:', err instanceof Error ? err.message : 'unknown error');
    return { stores, byPlan: null };
  }
  return { stores, byPlan };
}

export const readBanner = (raw: unknown): Banner => contracts.readStoredPlatformBanner(raw);
export const bannerState = (banner: Banner, now: Date) => contracts.platformBannerState(banner, now);
export const bannerSchema = contracts.platformBannerUpdateRequestSchema;
