import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { PosManagerPin, PosShift, Product, Store, StoreMember, User, signSession } from '@/lib/services';
import { SELLER_AUDIENCE } from '@/lib/accounts';
import { setMembershipLoader } from '../src/lib/data-plane';
import { setSessionUserLoader } from '../src/lib/session-user';
import { searchText } from '../src/lib/pos-counter';

// Sprint 10 (S10-B4, EP-34.US04): what the counter screen reads, through the real route handlers: the context (receipt name, tax, discount limit, approvers
// with or without a PIN, the person's open shift) and the catalog search (barcode, SKU, name; only products sold at the counter). Models stubbed, no database.

const SECRET = 's'.repeat(40);
const OWNER = '65c000000000000000000001';
const MANAGER = '65c000000000000000000002';
const MANAGER_NO_PIN = '65c000000000000000000003';
const CASHIER = '65c000000000000000000004';
const STAFF = '65c000000000000000000005';
const STORE = '65c000000000000000000011';

type Row = Record<string, any>;
type Handler = (request: NextRequest, context: any) => Promise<Response>;
const tokens: Record<string, string> = {};
let contextGET: Handler;
let productsGET: Handler;
let products: Row[];
let shifts: Row[];
let storeRow: Row;
let members: Record<string, string>;
let restore: () => void = () => {};
const same = (a: unknown, b: unknown) => String(a).toLowerCase() === String(b).toLowerCase();

before(async () => {
  process.env.SELLER_AUTH_SECRET = SECRET;
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  for (const [name, id] of [['owner', OWNER], ['manager', MANAGER], ['cashier', CASHIER], ['staff', STAFF]] as const) {
    tokens[name] = await signSession({ sub: id, role: 'seller' }, SECRET, SELLER_AUDIENCE);
  }
  contextGET = (await import('../src/app/api/stores/[id]/pos/context/route')).GET as Handler;
  productsGET = (await import('../src/app/api/stores/[id]/pos/products/route')).GET as Handler;
});

/** The value at a dotted path; through an array (variants.sku) it is every element's value. */
function valuesAt(row: Row, path: string): unknown[] {
  const [head, ...rest] = path.split('.');
  const value = row[head!];
  if (rest.length === 0) return Array.isArray(value) ? value : [value];
  if (Array.isArray(value)) return value.flatMap((item) => valuesAt(item as Row, rest.join('.')));
  return value && typeof value === 'object' ? valuesAt(value as Row, rest.join('.')) : [undefined];
}

/** A small Mongo matcher: equality, null, $in, $ne, $regex, $or, $and, dotted paths through arrays. */
function matches(row: Row, filter: Row): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or') {
      if (!(cond as Row[]).some((part) => matches(row, part))) return false;
      continue;
    }
    if (key === '$and') {
      if (!(cond as Row[]).every((part) => matches(row, part))) return false;
      continue;
    }
    const values = valuesAt(row, key);
    if (cond !== null && typeof cond === 'object' && !(cond instanceof mongoose.Types.ObjectId)) {
      if ('$regex' in cond) {
        const re = new RegExp(cond.$regex as string, (cond.$options as string) ?? '');
        if (!values.some((v) => typeof v === 'string' && re.test(v))) return false;
      }
      if ('$in' in cond && !values.some((v) => (cond.$in as unknown[]).some((c) => same(c, v)))) return false;
      if ('$ne' in cond && values.some((v) => v !== undefined && v !== null && same(v, cond.$ne))) return false;
      continue;
    }
    if (cond === null ? values.some((v) => v !== null && v !== undefined) : !values.some((v) => same(v, cond))) return false;
  }
  return true;
}

const chain = (value: () => unknown) => {
  let limitTo = Infinity;
  const q: any = {
    select: () => q,
    sort: () => q,
    limit: (n: number) => {
      limitTo = n;
      return q;
    },
    lean: async () => {
      const out = value();
      return Array.isArray(out) ? out.slice(0, limitTo) : out;
    },
  };
  return q;
};

function product(id: string, title: string, variants: Row[], channels = 'pos', extra: Row = {}): Row {
  return { _id: id, store: STORE, title, isPublished: true, isDemo: false, deletedAt: null, moderation: null, channels, variants, ...extra };
}
const variant = (id: string, title: string, price: number, extra: Row = {}): Row => ({ _id: id, title, sku: null, barcode: null, price, trackQuantity: true, stockQuantity: 5, position: 0, ...extra });

beforeEach(() => {
  members = { [MANAGER]: 'manager', [MANAGER_NO_PIN]: 'manager', [CASHIER]: 'cashier', [STAFF]: 'staff' };
  storeRow = {
    _id: STORE,
    name: 'Rang Bazaar',
    owner: OWNER,
    status: 'active',
    storefront: { tax: { enabled: true, ratePercent: 17, mode: 'exclusive', label: 'GST' } },
    paymentSettings: { pos: { cashierDiscountLimitPercent: 10, receiptStoreName: 'Rang Bazaar Liberty' } },
  };
  shifts = [{ _id: '65c0000000000000000000f1', store: STORE, cashier: CASHIER, register: 'Till 1', status: 'open', startingCash: 2000, openedAt: new Date('2026-12-05T05:00:00Z'), revision: 0 }];
  products = [
    product('65c0000000000000000000a1', 'Lawn kurta', [variant('65c0000000000000000000b1', 'Small', 2500, { sku: 'KUR-S', barcode: '8961234567890', position: 0 }), variant('65c0000000000000000000b2', 'Large', 2700, { sku: 'KUR-L', position: 1 })], 'both'),
    product('65c0000000000000000000a2', 'Chai mug', [variant('65c0000000000000000000b3', 'Default', 450, { sku: 'MUG-1', trackQuantity: false, stockQuantity: 0 })]),
    product('65c0000000000000000000a3', 'Online hoodie', [variant('65c0000000000000000000b4', 'Default', 3000, { sku: 'HOOD-1' })], 'online'),
    product('65c0000000000000000000a4', 'Draft kurta', [variant('65c0000000000000000000b5', 'Default', 1000, { sku: 'DRAFT-1' })], 'pos', { isPublished: false }),
    product('65c0000000000000000000a5', 'Deleted kurta', [variant('65c0000000000000000000b6', 'Default', 1000)], 'pos', { deletedAt: new Date() }),
  ];

  const S = Store as any;
  const M = StoreMember as any;
  const U = User as any;
  const P = PosManagerPin as any;
  const H = PosShift as any;
  const PR = Product as any;
  const saved: Row = {
    connect: (mongoose as any).connect,
    S: { exists: S.exists, findById: S.findById },
    M: { findOne: M.findOne, find: M.find },
    U: { find: U.find },
    P: { find: P.find },
    H: { findOne: H.findOne },
    PR: { find: PR.find },
  };
  (mongoose as any).connect = async () => mongoose;
  setSessionUserLoader(async () => ({ role: 'seller', accountStatus: 'active', tokenVersion: 0, emailVerifiedAt: new Date() }) as never);
  setMembershipLoader(async (storeId, userId) => (storeId === STORE && members[userId] ? { role: members[userId] } : null));
  S.exists = async (filter: Row) => (same(filter._id, STORE) && same(filter.owner, OWNER) ? { _id: STORE } : null);
  S.findById = (id: unknown) => chain(() => (same(id, STORE) ? storeRow : null));
  M.find = (filter: Row) =>
    chain(() => Object.entries(members).filter(([, role]) => role === filter.role && filter.status === 'active').map(([user]) => ({ user })));
  U.find = (filter: Row) => chain(() => (filter._id.$in as string[]).map((id) => ({ _id: id, name: same(id, OWNER) ? 'Bilal' : same(id, MANAGER) ? 'Sana' : '' })));
  P.find = (filter: Row) => chain(() => (filter.user.$in as string[]).filter((id) => same(id, OWNER) || same(id, MANAGER)).map((id) => ({ user: id })));
  H.findOne = (filter: Row) => chain(() => shifts.find((s) => same(s.store, filter.store) && same(s.cashier, filter.cashier) && s.status === filter.status) ?? null);
  PR.find = (filter: Row) => chain(() => products.filter((p) => matches(p, filter)));
  restore = () => {
    (mongoose as any).connect = saved.connect;
    Object.assign(S, saved.S);
    Object.assign(M, saved.M);
    Object.assign(U, saved.U);
    Object.assign(P, saved.P);
    Object.assign(H, saved.H);
    Object.assign(PR, saved.PR);
    setSessionUserLoader(null);
    setMembershipLoader(null);
  };
});

afterEach(() => restore());

function get(handler: Handler, who: string, path: string): Promise<Response> {
  const request = new NextRequest('http://seller.test' + path, { headers: { authorization: 'Bearer ' + tokens[who] } });
  return handler(request, { params: Promise.resolve({ id: STORE }) });
}
const search = async (who: string, q: string) => {
  const res = await get(productsGET, who, '/api/stores/' + STORE + '/pos/products?q=' + encodeURIComponent(q));
  return { status: res.status, body: (await res.json()) as { products: Row[] } };
};

test('the context: receipt name, tax, discount limit, approvers (who has a PIN, never the PIN), the cashier\'s own open shift', async () => {
  const res = await get(contextGET, 'cashier', '/api/stores/' + STORE + '/pos/context');
  assert.equal(res.status, 200);
  const ctx = (await res.json()) as Row;
  assert.equal(ctx.storeName, 'Rang Bazaar Liberty');
  assert.equal(ctx.canSell, true);
  assert.equal(ctx.discountLimitPercent, 10);
  assert.deepEqual(ctx.tax, { enabled: true, ratePercent: 17, mode: 'exclusive', label: 'GST' });
  assert.deepEqual(ctx.approvers, [
    { id: OWNER, name: 'Bilal', role: 'owner', pinSet: true },
    { id: MANAGER, name: 'Sana', role: 'manager', pinSet: true },
    { id: MANAGER_NO_PIN, name: 'Manager', role: 'manager', pinSet: false },
  ]);
  assert.equal(ctx.openShift.register, 'Till 1');
  assert.equal(ctx.openShift.startingCash, 2000);
  assert.equal(ctx.canManageShifts, false);
  assert.ok(!JSON.stringify(ctx).toLowerCase().includes('pinhash'));
});

test('the context: no open shift answers null; the store name is the store\'s own when the receipt has none; a manager may manage shifts', async () => {
  storeRow.paymentSettings = {};
  const ctx = (await (await get(contextGET, 'manager', '/api/stores/' + STORE + '/pos/context')).json()) as Row;
  assert.equal(ctx.openShift, null);
  assert.equal(ctx.storeName, 'Rang Bazaar');
  assert.equal(ctx.discountLimitPercent, 5, 'the default limit');
  assert.equal(ctx.canManageShifts, true);
});

test('a role without the counter (staff) is refused both reads', async () => {
  assert.equal((await get(contextGET, 'staff', '/api/stores/' + STORE + '/pos/context')).status, 403);
  assert.equal((await search('staff', 'kurta')).status, 403);
});

test('a scanned barcode or a SKU finds its product; letters in any case', async () => {
  const byBarcode = await search('cashier', '8961234567890');
  assert.equal(byBarcode.status, 200);
  assert.deepEqual(byBarcode.body.products.map((p) => p.title), ['Lawn kurta']);
  const kurta = byBarcode.body.products[0]!;
  assert.deepEqual(kurta.variants.map((v: Row) => [v.title, v.sku, v.barcode, v.price, v.stock]), [
    ['Small', 'KUR-S', '8961234567890', 2500, 5],
    ['Large', 'KUR-L', null, 2700, 5],
  ]);
  assert.deepEqual((await search('cashier', 'mug-1')).body.products.map((p) => p.title), ['Chai mug']);
  assert.equal((await search('cashier', 'mug-1')).body.products[0]!.variants[0].stock, null, 'not tracked: no count');
});

test('a name search matches every word; only products sold at the counter (published, not deleted, pos or both) are found', async () => {
  assert.deepEqual((await search('cashier', 'kurta')).body.products.map((p) => p.title), ['Lawn kurta']);
  assert.deepEqual((await search('cashier', 'LAWN kur')).body.products.map((p) => p.title), ['Lawn kurta']);
  assert.deepEqual((await search('cashier', 'hoodie')).body.products, [], 'online only');
  assert.deepEqual((await search('cashier', 'HOOD-1')).body.products, [], 'online only, by SKU');
  assert.deepEqual((await search('cashier', 'DRAFT-1')).body.products, [], 'not published');
  assert.deepEqual((await search('cashier', 'lawn (kurta')).body.products, [], 'a regex character is plain text');
});

test('an empty search answers the counter products, so the screen is never blank; the search text is cut at 64', async () => {
  const all = await search('cashier', '');
  assert.deepEqual(all.body.products.map((p) => p.title).sort(), ['Chai mug', 'Lawn kurta']);
  assert.equal(searchText('  x'.padEnd(100, 'y')).length, 64);
  assert.equal(searchText(null), '');
});
