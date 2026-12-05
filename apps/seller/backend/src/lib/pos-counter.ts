import type { PosCatalogProduct, PosCounterApprover, PosCounterContext } from '@markaz/contracts';
import { POS_SEARCH_LIMIT, POS_SEARCH_MAX, resolvePosSettings } from '@/lib/contracts';
import { HttpError } from '@/lib/http';
import { openShiftOf, posProductFilter, type PosActor } from '@/lib/pos-sales';
import { toPosShift } from '@/lib/pos-shifts';
import { PosManagerPin, Product, sellerCan, Store, StoreMember, User } from '@/lib/services';
import { readTax } from '@/lib/store-settings';
import { escapeRegex } from '@/lib/storefront/product-query';

/*
 * Sprint 10 (S10-B4, EP-34.US04): what the counter screen reads. The context (store name on the receipt, the tax, the cashier discount limit, who can approve
 * with a PIN, the person's open shift) and the catalog search (name, SKU or barcode; only products sold at the counter). Prices here are for showing; the sale
 * prices every line again on the server.
 */

type Row = Record<string, any>;

const whole = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0);

/** The people who can approve at this counter: the owner and the active managers, each with whether they have set a PIN. Never a PIN or its hash. */
async function approversOf(storeId: string, ownerId: string | null): Promise<PosCounterApprover[]> {
  const managers = (await StoreMember.find({ store: storeId, role: 'manager', status: 'active' }).select('user').lean()) as unknown as Row[];
  const people: { id: string; role: 'owner' | 'manager' }[] = [];
  if (ownerId) people.push({ id: ownerId, role: 'owner' });
  for (const member of managers) if (member.user) people.push({ id: String(member.user), role: 'manager' });
  if (people.length === 0) return [];
  const ids = people.map((person) => person.id);
  const [users, pins] = await Promise.all([
    User.find({ _id: { $in: ids } }).select('name').lean() as unknown as Promise<Row[]>,
    PosManagerPin.find({ store: storeId, user: { $in: ids } }).select('user').lean() as unknown as Promise<Row[]>,
  ]);
  const names = new Map(users.map((user) => [String(user._id), typeof user.name === 'string' && user.name.trim() !== '' ? user.name.trim() : null]));
  const withPin = new Set(pins.map((pin) => String(pin.user)));
  return people.map((person) => ({
    id: person.id,
    name: names.get(person.id) ?? (person.role === 'owner' ? 'Owner' : 'Manager'),
    role: person.role,
    pinSet: withPin.has(person.id),
  }));
}

/** GET /api/stores/:id/pos/context. */
export async function counterContext(storeId: string, actor: PosActor): Promise<PosCounterContext> {
  const store = (await Store.findById(storeId).select('name owner status storefront paymentSettings').lean()) as unknown as Row | null;
  if (!store) throw new HttpError(404, 'Store not found');
  const settings = resolvePosSettings((store.paymentSettings ?? {}).pos);
  const shift = await openShiftOf(storeId, actor);
  return {
    storeName: settings.receiptStoreName ?? String(store.name ?? ''),
    canSell: store.status === 'active' || store.status === 'pending',
    discountLimitPercent: settings.cashierDiscountLimitPercent,
    tax: readTax(store.storefront),
    approvers: await approversOf(storeId, store.owner ? String(store.owner) : null),
    openShift: shift ? toPosShift(shift) : null,
    canManageShifts: sellerCan(actor.role, 'pos.shifts.manage'),
  };
}

/** The search text: trimmed, at most POS_SEARCH_MAX characters. */
export function searchText(raw: string | null): string {
  return (raw ?? '').trim().slice(0, POS_SEARCH_MAX);
}

function toCatalogProduct(row: Row): PosCatalogProduct {
  const variants = Array.isArray(row.variants) ? (row.variants as Row[]) : [];
  return {
    productId: String(row._id),
    title: String(row.title ?? ''),
    variants: [...variants]
      .sort((a, b) => whole(a.position) - whole(b.position))
      .map((variant) => ({
        variantId: String(variant._id),
        title: String(variant.title ?? 'Default'),
        sku: typeof variant.sku === 'string' && variant.sku !== '' ? variant.sku : null,
        barcode: typeof variant.barcode === 'string' && variant.barcode !== '' ? variant.barcode : null,
        price: whole(variant.price),
        stock: variant.trackQuantity ? Math.max(0, whole(variant.stockQuantity)) : null,
      })),
  };
}

/**
 * GET /api/stores/:id/pos/products?q=. An exact barcode or SKU first (a scan), then names containing the words, at most POS_SEARCH_LIMIT products. Only
 * products sold at the counter (published, channels pos or both). An empty search answers the newest products, so the screen is never blank.
 */
export async function searchCatalog(storeId: string, raw: string | null): Promise<{ products: PosCatalogProduct[] }> {
  const q = searchText(raw);
  const base = posProductFilter(storeId);
  const fields = 'title variants';
  if (q === '') {
    const rows = (await Product.find(base).select(fields).sort({ createdAt: -1 }).limit(POS_SEARCH_LIMIT).lean()) as unknown as Row[];
    return { products: rows.map(toCatalogProduct) };
  }
  const codeRegex = { $regex: '^' + escapeRegex(q) + '$', $options: 'i' };
  const exact = (await Product.find({ ...base, $or: [{ 'variants.barcode': codeRegex }, { 'variants.sku': codeRegex }] })
    .select(fields)
    .limit(POS_SEARCH_LIMIT)
    .lean()) as unknown as Row[];
  const seen = new Set(exact.map((row) => String(row._id)));
  const words = q.split(/\s+/).filter(Boolean).slice(0, 5);
  const named = (await Product.find({ ...base, $and: words.map((word) => ({ title: { $regex: escapeRegex(word), $options: 'i' } })) })
    .select(fields)
    .sort({ title: 1 })
    .limit(POS_SEARCH_LIMIT)
    .lean()) as unknown as Row[];
  const rows = [...exact, ...named.filter((row) => !seen.has(String(row._id)))].slice(0, POS_SEARCH_LIMIT);
  return { products: rows.map(toCatalogProduct) };
}
