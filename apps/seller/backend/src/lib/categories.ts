import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { AuthContext } from '@/lib/auth';
import { CATEGORY_ORDER_MAX, CATEGORY_SLUG_MAX } from '@/lib/contracts';
import type { SellerCapability } from '@markaz/auth';
import { resolveOwnedStoreId } from '@/lib/data-plane';
import { Category, Media, Product } from '@/lib/services';

/** Machine-readable reasons for a refused category write. The dashboard reads them through the proxy. */
export type CategoryErrorCode = 'CATEGORY_IN_USE' | 'CATEGORY_SLUG_TAKEN' | 'CATEGORY_SLUG_REQUIRED' | 'CATEGORY_BANNER_INVALID';

/** The route error envelope with a code added: { errors: [{ message, code }] }. */
export function categoryError(
  status: number,
  code: CategoryErrorCode,
  message: string,
  extra: Record<string, unknown> = {},
): NextResponse {
  return NextResponse.json({ errors: [{ message, code, ...extra }] }, { status });
}

export const slugTaken = (): NextResponse =>
  categoryError(409, 'CATEGORY_SLUG_TAKEN', 'A category with this slug already exists in this store');

/** S11-B9a: a category picture must be one of this store's own images (never another store's file, never a video). Null when there is nothing wrong. */
export async function bannerProblem(storeId: string, banner: string | null | undefined): Promise<NextResponse | null> {
  if (typeof banner !== 'string') return null;
  const own = await Media.exists({ _id: banner, store: storeId, resourceType: { $ne: 'video' } } as never);
  return own ? null : categoryError(422, 'CATEGORY_BANNER_INVALID', 'Choose a picture from your own media library.', { field: 'banner' });
}

/** The categories as the dashboard reads them: each one that has a picture also carries its address (`bannerUrl`). No query when none has one. */
export async function withBannerUrls(storeId: string, docs: Record<string, unknown>[]): Promise<Record<string, unknown>[]> {
  const ids = docs.flatMap((doc) => (typeof doc.banner === 'string' && doc.banner !== '' ? [doc.banner] : []));
  if (ids.length === 0) return docs;
  const rows = (await Media.find({ _id: { $in: ids }, store: storeId } as never).select('url').lean()) as unknown as Array<{ _id: unknown; url?: unknown }>;
  const urls = new Map(rows.map((row) => [String(row._id), typeof row.url === 'string' ? row.url : null]));
  return docs.map((doc) => (typeof doc.banner === 'string' && doc.banner !== '' ? { ...doc, bannerUrl: urls.get(doc.banner) ?? null } : doc));
}

/**
 * The store a category request is about, verified against the signed-in seller. A seller may own several stores, so
 * the dashboard's x-store-id decides, then a ?storeId= query, then the seller's first store. A store the seller does
 * not own is refused with 403. A store named in the body is never read: the request contracts refuse the field.
 */
export async function resolveCategoryStoreId(request: NextRequest, ctx: AuthContext, capability: SellerCapability): Promise<string> {
  const requested = request.nextUrl.searchParams.get('storeId')?.trim();
  return resolveOwnedStoreId(request, ctx, requested ? { store: { equals: requested } } : null, { capability });
}

/** A slug from free text, or '' when it holds no Latin letter or digit, as in an Urdu name. */
export function slugFromText(text: string, maxLength: number): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
}

export const categorySlugFromName = (name: string): string => slugFromText(name, CATEGORY_SLUG_MAX);

/** The order that puts a new category after the store's last one. */
export async function nextCategoryOrder(storeId: string): Promise<number> {
  const last = await Category.findOne({ store: storeId }).sort({ order: -1 }).select('order').lean();
  return Math.min((last?.order ?? -1) + 1, CATEGORY_ORDER_MAX);
}

/**
 * How many products of this store still use a category, and how many of those sit in trash. A trashed product counts
 * (D-030): it can be restored, and every product needs a category (D-015). A permanently deleted one is gone.
 */
export async function countProductsInCategory(storeId: string, categoryId: string): Promise<{ total: number; trashed: number }> {
  const [total, trashed] = await Promise.all([
    Product.countDocuments({ store: storeId, categories: categoryId }),
    Product.countDocuments({ store: storeId, categories: categoryId, deletedAt: { $ne: null } }),
  ]);
  return { total, trashed };
}
