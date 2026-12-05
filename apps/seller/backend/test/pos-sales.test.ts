import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import {
  AuditLog,
  Order,
  PosManagerPin,
  PosReceiptCounter,
  PosShift,
  Product,
  Return,
  StockMovement,
  Store,
  StoreMember,
  User,
  hashManagerPin,
  signSession,
} from '@/lib/services';
import { SELLER_AUDIENCE } from '@/lib/accounts';
import { commissionBase, codCommissionDue } from '../src/lib/commission';
import { setMembershipLoader } from '../src/lib/data-plane';
import { setSessionUserLoader } from '../src/lib/session-user';
import { closeShift } from '../src/lib/pos-shifts';
import { reserveStock } from '../src/lib/storefront/stock';
import { StorefrontHttpError } from '../src/lib/storefront/errors';

// Sprint 10 (EP-34.US03, S10-B3): counter sales, receipts, the same-day void and refunds, through the real route handlers. Every model is stubbed in memory
// (the unique indexes and the atomic $inc / compare-and-set writes are emulated, and every call yields to the event loop so parallel requests interleave).
// No database.

const SECRET = 's'.repeat(40);
const OWNER = '65b000000000000000000001';
const MANAGER = '65b000000000000000000002';
const CASHIER = '65b000000000000000000003';
const CASHIER_2 = '65b000000000000000000004';
const STAFF = '65b000000000000000000005';
const STORE = '65b000000000000000000011';
const SHIRT = '65b0000000000000000000a1';
const MUG = '65b0000000000000000000a2';
const WEB_ONLY = '65b0000000000000000000a3';
const SHIRT_V = '65b0000000000000000000b1';
const MUG_V = '65b0000000000000000000b2';
const WEB_V = '65b0000000000000000000b3';
const PIN = '482915';

type Row = Record<string, any>;
type Handler = (request: NextRequest, context: any) => Promise<Response>;
const tokens: Record<string, string> = {};
let salesGET: Handler;
let salesPOST: Handler;
let saleGET: Handler;
let voidPOST: Handler;
let refundPOST: Handler;

let products: Row[];
let orders: Row[];
let returns: Row[];
let shifts: Row[];
let counters: Row[];
let pins: Row[];
let audits: Row[];
let movements: Row[];
let storeRow: Row;
let members: Record<string, string>;
let pinHash: string;
let restore: () => void = () => {};
let nextId = 0x200;
const newId = () => new mongoose.Types.ObjectId('65b00000000000000000' + (nextId++).toString(16).padStart(4, '0'));
const turn = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));
const same = (a: unknown, b: unknown) => String(a).toLowerCase() === String(b).toLowerCase();
/** A deep copy of plain objects and arrays; ObjectIds, Dates and other instances are kept as they are (a lean read returns fresh objects). */
const clone = <T>(value: T): T => {
  if (Array.isArray(value)) return value.map((item) => clone(item)) as T;
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value as Row).map(([k, v]) => [k, clone(v)])) as T;
  }
  return value;
};

before(async () => {
  process.env.SELLER_AUTH_SECRET = SECRET;
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  for (const [name, id] of [['owner', OWNER], ['manager', MANAGER], ['cashier', CASHIER], ['cashier2', CASHIER_2], ['staff', STAFF]] as const) {
    tokens[name] = await signSession({ sub: id, role: 'seller' }, SECRET, SELLER_AUDIENCE);
  }
  pinHash = await hashManagerPin(PIN);
  const list = await import('../src/app/api/stores/[id]/pos/sales/route');
  salesGET = list.GET as Handler;
  salesPOST = list.POST as Handler;
  saleGET = (await import('../src/app/api/stores/[id]/pos/sales/[saleId]/route')).GET as Handler;
  voidPOST = (await import('../src/app/api/stores/[id]/pos/sales/[saleId]/void/route')).POST as Handler;
  refundPOST = (await import('../src/app/api/stores/[id]/pos/sales/[saleId]/refunds/route')).POST as Handler;
});

/** A minimal Mongo matcher for the filters this code writes: equality, $in, $ne, $exists, and a variants.$elemMatch. */
function matches(row: Row, filter: Row): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === 'variants' && cond && typeof cond === 'object' && '$elemMatch' in cond) {
      const wanted = cond.$elemMatch as Row;
      const variant = (row.variants as Row[]).find((v) => same(v._id, wanted._id));
      if (!variant) return false;
      if (wanted.trackQuantity !== undefined && variant.trackQuantity !== wanted.trackQuantity) return false;
      if (wanted.stockQuantity && variant.stockQuantity < wanted.stockQuantity.$gte) return false;
      continue;
    }
    const value = row[key];
    if (cond !== null && typeof cond === 'object' && !(cond instanceof mongoose.Types.ObjectId) && !(cond instanceof Date)) {
      if ('$in' in cond && !(cond.$in as unknown[]).some((c) => (c === null ? value === null || value === undefined : same(c, value)))) return false;
      if ('$ne' in cond && (cond.$ne === null ? value === null || value === undefined : value !== undefined && same(cond.$ne, value))) return false;
      if ('$exists' in cond && (value !== undefined) !== cond.$exists) return false;
      continue;
    }
    if (cond === null ? value !== null && value !== undefined : !same(cond, value)) return false;
  }
  return true;
}

const chain = (value: () => unknown | Promise<unknown>) => {
  let sortKey: string | null = null;
  let limitTo = Infinity;
  const q: any = {
    select: () => q,
    sort: (spec: Row) => {
      sortKey = Object.keys(spec)[0] ?? null;
      return q;
    },
    limit: (n: number) => {
      limitTo = n;
      return q;
    },
    lean: async () => {
      await turn();
      let out = await value();
      if (Array.isArray(out)) {
        if (sortKey) out = [...out].sort((a: Row, b: Row) => new Date(b[sortKey!]).getTime() - new Date(a[sortKey!]).getTime());
        out = out.slice(0, limitTo);
      }
      return clone(out);
    },
  };
  return q;
};
const dup = (pattern: Row) => Object.assign(new Error('E11000 duplicate key error'), { code: 11000, keyPattern: pattern });

/** Applies $set, $inc and $push of one update to a row. */
function apply(row: Row, update: Row): void {
  Object.assign(row, update.$set ?? {});
  for (const [key, by] of Object.entries(update.$inc ?? {})) {
    if (key === 'variants.$.stockQuantity') continue;
    row[key] = (row[key] ?? 0) + (by as number);
  }
  for (const [key, value] of Object.entries(update.$push ?? {})) row[key] = [...(row[key] ?? []), value];
}

function product(id: string, variant: string, title: string, price: number, stock: number, channels: string): Row {
  return { _id: id, store: STORE, title, isPublished: true, isDemo: false, deletedAt: null, moderation: null, channels, variants: [{ _id: variant, title: 'Default', sku: title.toUpperCase(), price, trackQuantity: true, stockQuantity: stock }] };
}

beforeEach(() => {
  products = [product(SHIRT, SHIRT_V, 'Shirt', 1000, 10, 'both'), product(MUG, MUG_V, 'Mug', 450, 3, 'pos'), product(WEB_ONLY, WEB_V, 'Web hoodie', 2000, 5, 'online')];
  orders = [];
  returns = [];
  counters = [];
  audits = [];
  movements = [];
  members = { [MANAGER]: 'manager', [CASHIER]: 'cashier', [CASHIER_2]: 'cashier', [STAFF]: 'staff' };
  shifts = [
    { _id: newId(), store: STORE, cashier: CASHIER, register: 'Till 1', status: 'open', startingCash: 5000, openedAt: new Date(), revision: 0 },
    { _id: newId(), store: STORE, cashier: MANAGER, register: 'Till 2', status: 'open', startingCash: 0, openedAt: new Date(), revision: 0 },
  ];
  pins = [{ _id: newId(), store: STORE, user: MANAGER, pinHash, failedAttempts: 0, lockedUntil: null, revision: 0 }];
  storeRow = { _id: STORE, name: 'Rang Bazaar', status: 'active', storefront: {}, paymentSettings: { pos: { cashierDiscountLimitPercent: 5, receiptHeader: 'Main Boulevard, Lahore', receiptFooter: 'Thank you!' } } };

  const S = Store as any;
  const M = StoreMember as any;
  const U = User as any;
  const P = PosManagerPin as any;
  const H = PosShift as any;
  const C = PosReceiptCounter as any;
  const PR = Product as any;
  const SM = StockMovement as any;
  const O = Order as any;
  const R = Return as any;
  const A = AuditLog as any;
  const saved: Row = {
    connect: (mongoose as any).connect,
    S: { exists: S.exists, findById: S.findById },
    M: { findOne: M.findOne },
    U: { findById: U.findById },
    P: { findOne: P.findOne, updateOne: P.updateOne },
    H: { findOne: H.findOne, find: H.find, findOneAndUpdate: H.findOneAndUpdate },
    C: { findOneAndUpdate: C.findOneAndUpdate },
    PR: { find: PR.find, findOneAndUpdate: PR.findOneAndUpdate, exists: PR.exists },
    SM: { create: SM.create },
    O: { findOne: O.findOne, find: O.find, create: O.create, findOneAndUpdate: O.findOneAndUpdate },
    R: { find: R.find, create: R.create, exists: R.exists },
    A: { create: A.create },
  };
  (mongoose as any).connect = async () => mongoose;
  setSessionUserLoader(async () => ({ role: 'seller', accountStatus: 'active', tokenVersion: 0, emailVerifiedAt: new Date() }) as never);
  setMembershipLoader(async (storeId, userId) => (storeId === STORE && members[userId] ? { role: members[userId] } : null));
  S.exists = async (filter: Row) => (same(filter._id, STORE) && same(filter.owner, OWNER) ? { _id: STORE } : null);
  S.findById = (id: unknown) => chain(() => (same(id, STORE) ? storeRow : null));
  M.findOne = (filter: Row) => chain(() => (same(filter.store, STORE) && members[String(filter.user)] && filter.status === 'active' ? { role: members[String(filter.user)] } : null));
  U.findById = (id: unknown) => chain(() => ({ _id: id, name: same(id, CASHIER) ? 'Ayesha Khan' : 'Store Person' }));
  P.findOne = (filter: Row) => chain(() => pins.find((p) => same(p.store, filter.store) && same(p.user, filter.user)) ?? null);
  P.updateOne = async (filter: Row, update: Row) => {
    const row = pins.find((p) => same(p._id, filter._id) && p.revision === filter.revision);
    if (row) apply(row, update);
    return { modifiedCount: row ? 1 : 0 };
  };
  H.findOne = (filter: Row) => chain(() => shifts.find((s) => matches(s, filter)) ?? null);
  H.find = (filter: Row) => chain(() => shifts.filter((s) => matches(s, filter)));
  H.findOneAndUpdate = (filter: Row, update: Row) => chain(() => {
    const row = shifts.find((s) => matches(s, filter));
    if (!row) return null;
    apply(row, update);
    return row;
  });
  // The receipt counter: the match and the $inc are one step (MongoDB's guarantee for one document); the upsert creates the row once.
  C.findOneAndUpdate = (filter: Row, update: Row) => chain(() => {
    let row = counters.find((c) => same(c.store, filter.store) && c.registerCode === filter.registerCode);
    if (!row) {
      row = { _id: newId(), store: filter.store, registerCode: filter.registerCode, seq: 0 };
      counters.push(row);
    }
    row.seq += update.$inc.seq;
    return row;
  });
  PR.find = (filter: Row) => chain(() => products.filter((p) => same(p.store, filter.store) && (filter._id.$in as string[]).some((id) => same(id, p._id))));
  PR.findOneAndUpdate = (filter: Row, update: Row) => chain(() => {
    const row = products.find((p) => matches(p, filter));
    if (!row) return null;
    const variant = (row.variants as Row[]).find((v) => same(v._id, filter.variants.$elemMatch._id))!;
    variant.stockQuantity += update.$inc['variants.$.stockQuantity'];
    return { variants: row.variants };
  });
  PR.exists = async (filter: Row) => {
    await turn();
    return products.some((p) => matches(p, filter)) ? { _id: filter._id } : null;
  };
  SM.create = async (doc: Row) => {
    movements.push(doc);
    return doc;
  };
  O.findOne = (filter: Row) => chain(() => orders.find((o) => matches(o, filter)) ?? null);
  O.find = (filter: Row) => chain(() => orders.filter((o) => matches(o, filter)));
  // The unique indexes: {store, idempotencyKey} (partial), {store, orderId}, {store, receiptNumber} (partial).
  O.create = async (doc: Row) => {
    await turn();
    if (doc.idempotencyKey && orders.some((o) => same(o.store, doc.store) && o.idempotencyKey === doc.idempotencyKey)) throw dup({ store: 1, idempotencyKey: 1 });
    if (orders.some((o) => same(o.store, doc.store) && o.orderId === doc.orderId)) throw dup({ store: 1, orderId: 1 });
    if (doc.receiptNumber && orders.some((o) => same(o.store, doc.store) && o.receiptNumber === doc.receiptNumber)) throw dup({ store: 1, receiptNumber: 1 });
    const row = { ...clone(doc), _id: String(doc._id), createdAt: doc.createdAt ?? new Date(), updatedAt: new Date() };
    orders.push(row);
    return clone(row);
  };
  O.findOneAndUpdate = (filter: Row, update: Row) => chain(() => {
    const row = orders.find((o) => matches(o, filter));
    if (!row) return null;
    apply(row, update);
    return row;
  });
  R.find = (filter: Row) => chain(() => returns.filter((r) => matches(r, filter)));
  R.exists = async (filter: Row) => {
    await turn();
    return returns.some((r) => matches(r, filter)) ? { _id: 'x' } : null;
  };
  R.create = async (doc: Row) => {
    await turn();
    if (returns.some((r) => same(r.store, doc.store) && r.returnNumber === doc.returnNumber)) throw dup({ store: 1, returnNumber: 1 });
    const row = { ...clone(doc), createdAt: new Date(), updatedAt: new Date() };
    returns.push(row);
    return clone(row);
  };
  A.create = async (doc: Row) => {
    audits.push(doc);
    return { _id: newId() };
  };
  restore = () => {
    (mongoose as any).connect = saved.connect;
    Object.assign(S, saved.S);
    Object.assign(M, saved.M);
    Object.assign(U, saved.U);
    Object.assign(P, saved.P);
    Object.assign(H, saved.H);
    Object.assign(C, saved.C);
    Object.assign(PR, saved.PR);
    Object.assign(SM, saved.SM);
    Object.assign(O, saved.O);
    Object.assign(R, saved.R);
    Object.assign(A, saved.A);
    setSessionUserLoader(null);
    setMembershipLoader(null);
  };
});

afterEach(() => restore());

// ------------------------------------------------------------------------------------------------------------- helpers

let keySeq = 0;
const freshKey = () => 'pos-sale-key-' + (keySeq++).toString().padStart(6, '0');

function call(handler: Handler, who: string, path: string, method: string, body: unknown, params: Row, headers: Row = {}): Promise<Response> {
  const request = new NextRequest('http://seller.test' + path, {
    method,
    headers: { authorization: 'Bearer ' + tokens[who], ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return handler(request, { params: Promise.resolve(params) });
}

const sell = (who: string, body: unknown, key: string | null = freshKey()) =>
  call(salesPOST, who, '/api/stores/' + STORE + '/pos/sales', 'POST', body, { id: STORE }, key === null ? {} : { 'idempotency-key': key });
const voidSale = (who: string, saleId: string, body: unknown) => call(voidPOST, who, '/api/stores/' + STORE + '/pos/sales/' + saleId + '/void', 'POST', body, { id: STORE, saleId });
const refund = (who: string, saleId: string, body: unknown) => call(refundPOST, who, '/api/stores/' + STORE + '/pos/sales/' + saleId + '/refunds', 'POST', body, { id: STORE, saleId });
const codeOf = async (res: Response) => ((await res.json()) as { code?: string }).code;
const stockOf = (id: string) => (products.find((p) => p._id === id)!.variants as Row[])[0]!.stockQuantity as number;
const manager = { approverId: MANAGER, pin: PIN };
const shirt = (qty: number, extra: Row = {}) => ({ productId: SHIRT, variantId: SHIRT_V, qty, ...extra });

// ---------------------------------------------------------------------------------------------------------------- sale

test('a sale: the server prices every line (a tampered unitPrice is ignored), takes the stock, writes a POS order with a receipt number, and no commission', async () => {
  const res = await sell('cashier', { lines: [shirt(2, { unitPrice: 1 }), { productId: MUG, variantId: MUG_V, qty: 1 }], payments: [{ method: 'cash', amount: 3000 }], customerPhone: '0300 1234567' });
  assert.equal(res.status, 201);
  const { sale, receipt } = (await res.json()) as { sale: Row; receipt: Row };
  assert.equal(receipt.subtotal, 2450, '2 x 1000 + 450, the catalog prices');
  assert.equal(receipt.total, 2450);
  assert.equal(receipt.change, 550);
  assert.equal(receipt.paid, 3000);
  assert.equal(sale.receiptNumber, 'POS-TILL1-000001');
  assert.equal(receipt.storeName, 'Rang Bazaar');
  assert.equal(receipt.header, 'Main Boulevard, Lahore');
  assert.equal(receipt.footer, 'Thank you!');
  assert.equal(receipt.cashierName, 'Ayesha Khan');
  assert.equal(receipt.register, 'Till 1');
  assert.deepEqual(receipt.lines.map((l: Row) => [l.title, l.qty, l.unitPrice, l.lineTotal]), [['Shirt', 2, 1000, 2000], ['Mug', 1, 450, 450]]);
  assert.deepEqual(receipt.payments, [{ method: 'cash', label: 'Cash', amount: 3000 }]);
  assert.equal(receipt.customerPhone, '+923001234567');
  assert.equal(stockOf(SHIRT), 8);
  assert.equal(stockOf(MUG), 2);
  const order = orders[0]!;
  assert.equal(order.channel, 'pos');
  assert.equal(order.status, 'delivered');
  assert.equal(order.paymentStatus, 'paid');
  assert.equal(order.posCashNet, 2450, 'the cash that stays in the drawer');
  assert.equal(String(order.posShift), String(shifts[0]!._id));
  assert.equal(commissionBase(order as never), 0, 'D-121: a POS order has no commission base');
  assert.equal(codCommissionDue(order as never), false);
  assert.ok(movements.every((m) => m.reason === 'pos_sale'));
  assert.ok(audits.some((a) => a.action === 'pos.sale'));
});

test('tax comes from the store: exclusive is added to the total, inclusive is extracted and the total stays', async () => {
  storeRow.storefront = { tax: { enabled: true, ratePercent: 17, mode: 'exclusive', label: 'GST' } };
  let { receipt } = (await (await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'card', amount: 1170 }] })).json()) as { receipt: Row };
  assert.equal(receipt.taxAmount, 170);
  assert.equal(receipt.total, 1170);
  assert.equal(receipt.taxLabel, 'GST');
  assert.equal(receipt.taxMode, 'exclusive');
  storeRow.storefront = { tax: { enabled: true, ratePercent: 17, mode: 'inclusive', label: 'GST' } };
  ({ receipt } = (await (await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'card', amount: 1000 }] })).json()) as { receipt: Row });
  assert.equal(receipt.taxAmount, 145, 'round(1000 x 17 / 117)');
  assert.equal(receipt.total, 1000);
  assert.equal(receipt.taxMode, 'inclusive');
});

test('split payments: cash plus card with change from the cash; short, and non-cash payments over the total are refused', async () => {
  const res = await sell('cashier', { lines: [shirt(3)], payments: [{ method: 'card', amount: 2000 }, { method: 'cash', amount: 1500 }] });
  assert.equal(res.status, 201);
  const { receipt } = (await res.json()) as { receipt: Row };
  assert.equal(receipt.change, 500);
  assert.equal(orders[0]!.posCashNet, 1000);
  assert.equal(orders[0]!.paymentMethod, 'card', 'the method that paid the most');
  assert.equal(await codeOf(await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 999 }] })), 'POS_PAYMENT_SHORT');
  assert.equal(await codeOf(await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'card', amount: 1500 }] })), 'POS_PAYMENT_INVALID');
  assert.equal(await codeOf(await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'jazzcash', amount: 600 }, { method: 'card', amount: 500 }] })), 'POS_PAYMENT_INVALID', 'two non-cash payments over the total');
  assert.equal(stockOf(SHIRT), 7, 'only the first sale took stock');
});

test('one Idempotency-Key = one sale: a retry answers the same sale, a double click makes one, the key with another body is refused, no key is a 400', async () => {
  const body = { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] };
  const key = freshKey();
  const first = await sell('cashier', body, key);
  assert.equal(first.status, 201);
  const again = await sell('cashier', body, key);
  assert.equal(again.status, 200);
  assert.equal(again.headers.get('Idempotent-Replay'), 'true');
  assert.equal(((await again.json()) as { sale: Row }).sale.receiptNumber, 'POS-TILL1-000001');
  assert.equal(orders.length, 1);
  assert.equal(stockOf(SHIRT), 9);

  const doubleKey = freshKey();
  const [a, b] = await Promise.all([sell('cashier', body, doubleKey), sell('cashier', body, doubleKey)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  assert.equal(orders.length, 2, 'the double click made one sale');
  assert.equal(stockOf(SHIRT), 8, 'the loser gave its unit back');

  assert.equal(await codeOf(await sell('cashier', { ...body, lines: [shirt(2)] }, key)), 'IDEMPOTENCY_CONFLICT');
  const noKey = await sell('cashier', body, null);
  assert.equal(noKey.status, 400);
  assert.equal(await codeOf(noKey), 'IDEMPOTENCY_KEY_REQUIRED');
});

test('S10-B4: a retry after a reload sends the sale without the PIN; the same key answers the sale already approved, and makes no second one', async () => {
  const key = freshKey();
  const body = { lines: [shirt(1)], discount: { type: 'percent', value: 20 }, payments: [{ method: 'cash', amount: 800 }] };
  const first = await sell('cashier', { ...body, approval: manager }, key);
  assert.equal(first.status, 201);
  const sale = ((await first.json()) as { sale: Row }).sale;
  const retry = await sell('cashier', body, key);
  assert.equal(retry.status, 200, 'answered from the first sale');
  assert.equal(retry.headers.get('idempotent-replay'), 'true');
  assert.equal(((await retry.json()) as { sale: Row }).sale.id, sale.id);
  assert.equal(orders.length, 1);
  assert.equal(stockOf(SHIRT), 9);
  const other = await sell('cashier', { ...body, payments: [{ method: 'cash', amount: 900 }] }, key);
  assert.equal(other.status, 409, 'the same key with another sale is still refused');
});

test('the last unit sold online and at the counter at the same time: exactly one wins, stock never goes below zero', async () => {
  for (let round = 0; round < 5; round += 1) {
    (products[0]!.variants as Row[])[0]!.stockQuantity = 1;
    const online = reserveStock(STORE, SHIRT, SHIRT_V, 1, newId().toHexString()).then(
      () => 'online',
      (err: unknown) => (err instanceof StorefrontHttpError ? err.code : 'error'),
    );
    const counter = sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] }).then(async (res) => (res.status === 201 ? 'counter' : await codeOf(res)));
    const results = await Promise.all([online, counter]);
    assert.equal(results.filter((r) => r === 'online' || r === 'counter').length, 1, JSON.stringify(results));
    assert.ok(results.includes('OUT_OF_STOCK'), JSON.stringify(results));
    assert.equal(stockOf(SHIRT), 0);
  }
});

test('a sale that would oversell fails whole: the lines already taken go back and no order is written', async () => {
  const res = await sell('cashier', { lines: [shirt(2), { productId: MUG, variantId: MUG_V, qty: 4 }], payments: [{ method: 'cash', amount: 5000 }] });
  assert.equal(res.status, 409);
  assert.equal(await codeOf(res), 'OUT_OF_STOCK');
  assert.equal(stockOf(SHIRT), 10);
  assert.equal(stockOf(MUG), 3);
  assert.equal(orders.length, 0);
});

test('refusals: an online-only product, no open shift, a staff member, a store that cannot sell, a bad phone', async () => {
  const web = await sell('cashier', { lines: [{ productId: WEB_ONLY, variantId: WEB_V, qty: 1 }], payments: [{ method: 'cash', amount: 2000 }] });
  assert.equal(web.status, 422);
  assert.equal(await codeOf(web), 'PRODUCT_UNAVAILABLE');
  assert.equal(await codeOf(await sell('cashier2', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] })), 'SHIFT_NOT_OPEN');
  assert.equal(await codeOf(await sell('staff', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] })), 'CAPABILITY_DENIED');
  assert.equal((await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }], customerPhone: '12345678' })).status, 400);
  storeRow.status = 'suspended';
  assert.equal(await codeOf(await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] })), 'POS_STORE_UNAVAILABLE');
  assert.equal(orders.length, 0);
  assert.equal(stockOf(SHIRT), 10);
});

test('discount: within the cashier limit needs no PIN; above it needs a manager PIN, which is checked and audited with who asked and who approved', async () => {
  const within = await sell('cashier', { lines: [shirt(2)], discount: { type: 'percent', value: 5 }, payments: [{ method: 'cash', amount: 1900 }] });
  assert.equal(within.status, 201);
  assert.equal(((await within.json()) as { receipt: Row }).receipt.discount, 100);

  const body = { lines: [shirt(2)], discount: { type: 'amount', value: 300 }, payments: [{ method: 'cash', amount: 1700 }] };
  const missing = await sell('cashier', body);
  assert.equal(missing.status, 403);
  assert.equal(await codeOf(missing), 'POS_APPROVAL_REQUIRED');
  assert.equal(await codeOf(await sell('cashier', { ...body, approval: { approverId: MANAGER, pin: '111111' } })), 'PIN_INVALID');
  assert.equal(await codeOf(await sell('cashier', { ...body, approval: { approverId: CASHIER_2, pin: PIN } })), 'PIN_INVALID', 'a cashier cannot approve');
  const approved = await sell('cashier', { ...body, approval: manager });
  assert.equal(approved.status, 201);
  assert.equal(((await approved.json()) as { receipt: Row }).receipt.total, 1700);
  const order = orders.at(-1)!;
  assert.equal(String(order.posDiscountApprovedBy), MANAGER);
  const approval = audits.find((a) => a.action === 'pos.pin.approve')!;
  assert.equal(approval.details.action, 'discount_over_limit');
  assert.equal(approval.details.requestedBy, CASHIER);
  assert.equal(approval.details.approver, MANAGER);
  assert.equal(JSON.stringify(audits).includes(PIN), false, 'the PIN never reaches an audit entry');
});

test('receipt numbers come from an atomic counter per register: parallel sales never collide, another register has its own series', async () => {
  const results = await Promise.all(Array.from({ length: 6 }, () => sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] })));
  assert.ok(results.every((r) => r.status === 201));
  const numbers = orders.map((o) => o.receiptNumber).sort();
  assert.deepEqual(numbers, ['POS-TILL1-000001', 'POS-TILL1-000002', 'POS-TILL1-000003', 'POS-TILL1-000004', 'POS-TILL1-000005', 'POS-TILL1-000006']);
  const other = await sell('manager', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] });
  assert.equal(((await other.json()) as { sale: Row }).sale.receiptNumber, 'POS-TILL2-000001');
});

test('a receipt is read back as it was printed; a cashier lists their own sales, the manager the store\'s', async () => {
  const { sale } = (await (await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] })).json()) as { sale: Row };
  await sell('manager', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] });
  storeRow.paymentSettings.pos.receiptFooter = 'Changed later';
  const read = await call(saleGET, 'cashier', '/api/stores/' + STORE + '/pos/sales/' + sale.id, 'GET', undefined, { id: STORE, saleId: sale.id });
  assert.equal(read.status, 200);
  const { receipt, share } = (await read.json()) as { receipt: Row; share: { text: string; whatsappUrl: string } };
  assert.equal(receipt.footer, 'Thank you!', 'the receipt keeps the footer of the sale');
  assert.ok(share.text.includes(sale.receiptNumber) && share.text.includes('Thank you!'), 'the share text is the stored receipt');
  assert.ok(share.whatsappUrl.startsWith('https://wa.me/?text='), 'no phone on the sale: the seller picks the chat');
  assert.equal(decodeURIComponent(share.whatsappUrl.slice('https://wa.me/?text='.length)), share.text);
  assert.equal(receipt.receiptNumber, sale.receiptNumber);
  const mine = (await (await call(salesGET, 'cashier', '/api/stores/' + STORE + '/pos/sales', 'GET', undefined, { id: STORE })).json()) as { sales: Row[] };
  assert.equal(mine.sales.length, 1);
  const all = (await (await call(salesGET, 'manager', '/api/stores/' + STORE + '/pos/sales', 'GET', undefined, { id: STORE })).json()) as { sales: Row[] };
  assert.equal(all.sales.length, 2);
  const unknown = await call(saleGET, 'cashier', '/api/stores/' + STORE + '/pos/sales/' + newId(), 'GET', undefined, { id: STORE, saleId: String(newId()) });
  assert.equal(unknown.status, 404);
});

// ---------------------------------------------------------------------------------------------------------------- void

test('void: the same day with a manager PIN cancels the sale and puts the stock back once; a second void and a void without a PIN are refused', async () => {
  const { sale } = (await (await sell('cashier', { lines: [shirt(2)], payments: [{ method: 'cash', amount: 2000 }] })).json()) as { sale: Row };
  assert.equal(stockOf(SHIRT), 8);
  assert.equal((await voidSale('cashier', sale.id, { reason: 'wrong item' })).status, 400, 'the approval is required');
  assert.equal(await codeOf(await voidSale('cashier', sale.id, { approval: { approverId: MANAGER, pin: '000000' }, reason: 'wrong item' })), 'PIN_INVALID');
  const [a, b] = await Promise.all([voidSale('cashier', sale.id, { approval: manager, reason: 'wrong item' }), voidSale('cashier', sale.id, { approval: manager, reason: 'wrong item' })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  assert.equal(stockOf(SHIRT), 10, 'the stock went back once');
  const order = orders[0]!;
  assert.equal(order.status, 'cancelled');
  assert.equal(String(order.voidApprovedBy), MANAGER);
  assert.equal(String(order.voidShift), String(shifts[0]!._id), 'the cash came back out of the cashier\'s drawer');
  assert.ok(audits.some((x) => x.action === 'pos.sale.void' && x.details.approvedBy === MANAGER));
  assert.ok(audits.some((x) => x.action === 'pos.pin.approve' && x.details.action === 'void' && x.details.requestedBy === CASHIER));
  assert.equal(await codeOf(await voidSale('cashier', sale.id, { approval: manager, reason: 'again' })), 'POS_VOID_NOT_ALLOWED');
});

test('void: only today in Pakistan time; a sale with a refund cannot be voided', async () => {
  const { sale } = (await (await sell('cashier', { lines: [shirt(2)], payments: [{ method: 'cash', amount: 2000 }] })).json()) as { sale: Row };
  orders[0]!.createdAt = new Date(Date.now() - 26 * 3_600_000);
  assert.equal(await codeOf(await voidSale('cashier', sale.id, { approval: manager, reason: 'too late' })), 'POS_VOID_NOT_ALLOWED');
  orders[0]!.createdAt = new Date();
  assert.equal((await refund('cashier', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1 }], method: 'cash', approval: manager })).status, 201);
  assert.equal(await codeOf(await voidSale('cashier', sale.id, { approval: manager, reason: 'after a refund' })), 'POS_VOID_NOT_ALLOWED');
});

// -------------------------------------------------------------------------------------------------------------- refund

test('three partial refunds (discount and exclusive tax) add up to the sale total exactly; stock goes back; the sale ends returned; commission stays zero', async () => {
  storeRow.storefront = { tax: { enabled: true, ratePercent: 17, mode: 'exclusive', label: 'GST' } };
  const { sale, receipt } = (await (await sell('cashier', { lines: [shirt(3)], discount: { type: 'amount', value: 100 }, payments: [{ method: 'cash', amount: 3393 }] })).json()) as { sale: Row; receipt: Row };
  assert.equal(receipt.total, 3393, '3000 - 100 + 17% of 2900');
  const amounts: number[] = [];
  for (let i = 0; i < 3; i += 1) {
    const res = await refund('cashier', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1 }], method: 'cash', approval: manager });
    assert.equal(res.status, 201);
    amounts.push(((await res.json()) as { amount: number }).amount);
  }
  assert.equal(amounts.reduce((s, a) => s + a, 0), 3393, JSON.stringify(amounts));
  assert.equal(stockOf(SHIRT), 10);
  assert.equal(orders[0]!.status, 'returned');
  assert.ok(returns.every((r) => r.status === 'refunded' && String(r.posShift) === String(shifts[0]!._id)));
  assert.equal(commissionBase(orders[0] as never), 0);
  const more = await refund('cashier', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1 }], method: 'cash', approval: manager });
  assert.equal(more.status, 409);
});

test('refund: more than is left, an item not on the sale, a cash refund without an open shift, and no PIN are refused; restock false keeps the stock', async () => {
  const { sale } = (await (await sell('cashier', { lines: [shirt(2)], payments: [{ method: 'card', amount: 2000 }] })).json()) as { sale: Row };
  const tooMany = await refund('cashier', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 3 }], method: 'cash', approval: manager });
  assert.equal(tooMany.status, 422);
  assert.equal(await codeOf(tooMany), 'POS_REFUND_INVALID');
  assert.equal((await refund('cashier', sale.id, { items: [{ productId: MUG, variantId: MUG_V, quantity: 1 }], method: 'cash', approval: manager })).status, 400);
  assert.equal(await codeOf(await refund('cashier2', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1 }], method: 'cash', approval: manager })), 'SHIFT_NOT_OPEN');
  assert.equal((await refund('cashier', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1 }], method: 'cash' })).status, 400);
  const damaged = await refund('cashier2', sale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1, restock: false }], method: 'jazzcash', reason: 'damaged', approval: manager });
  assert.equal(damaged.status, 201, 'a refund that is not cash needs no shift');
  assert.equal(stockOf(SHIRT), 8, 'a damaged item does not go back on the shelf');
  assert.equal(returns[0]!.posShift, undefined);
  assert.ok(audits.some((a) => a.action === 'pos.sale.refund' && a.details.approvedBy === MANAGER && a.details.method === 'jazzcash'));
});

// --------------------------------------------------------------------------------------------------------- the drawer

test('the shift drawer: cash kept from sales, minus cash refunds and voids of another shift\'s sales paid out of it', async () => {
  const till1 = shifts[0]!;
  const till2 = shifts[1]!;
  // Till 1: a cash sale of 2000 (paid 2500, change 500) and a card sale.
  const { sale: cashSale } = (await (await sell('cashier', { lines: [shirt(2)], payments: [{ method: 'cash', amount: 2500 }] })).json()) as { sale: Row };
  await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'card', amount: 1000 }] });
  // A sale in Till 1 voided in the same shift adds nothing.
  const { sale: voided } = (await (await sell('cashier', { lines: [shirt(1)], payments: [{ method: 'cash', amount: 1000 }] })).json()) as { sale: Row };
  assert.equal((await voidSale('cashier', voided.id, { approval: manager, reason: 'mistake' })).status, 200);
  // The manager at Till 2 refunds one shirt of the Till 1 cash sale in cash: it leaves Till 2's drawer.
  assert.equal((await refund('manager', cashSale.id, { items: [{ productId: SHIRT, variantId: SHIRT_V, quantity: 1 }], method: 'cash', approval: manager })).status, 201);

  const actor1 = { userId: CASHIER, userObjectId: new mongoose.Types.ObjectId(CASHIER), role: 'cashier' };
  const closed1 = await closeShift(STORE, actor1, String(till1._id), { countedCash: 7000, revision: 0 }, false);
  assert.equal(closed1.cashSales, 2000);
  assert.equal(closed1.cashOut, 0);
  assert.equal(closed1.expectedCash, 7000);
  assert.equal(closed1.difference, 0);
  const actor2 = { userId: MANAGER, userObjectId: new mongoose.Types.ObjectId(MANAGER), role: 'manager' };
  const closed2 = await closeShift(STORE, actor2, String(till2._id), { countedCash: 0, revision: 0 }, true);
  assert.equal(closed2.cashSales, 0);
  assert.equal(closed2.cashOut, 1000);
  assert.equal(closed2.expectedCash, -1000, 'the refund came out of a drawer that took nothing');
  assert.equal(closed2.difference, 1000);
});
