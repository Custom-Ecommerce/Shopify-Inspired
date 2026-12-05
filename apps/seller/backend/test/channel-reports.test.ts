import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as contractsNs from '@markaz/contracts';
import { unwrapCjs } from '@/lib/cjs';
import { CommissionEntry, DailyStat, Order, Product, ProductDailyStat, Store, Subscription, User } from '@/lib/services';
import { ANALYTICS_SHIFTS_MAX, buildAnalytics, channelSales } from '../src/lib/analytics';
import { buildKpi, channelPipeline, toChannelSplit } from '../src/lib/admin-kpi';
import { aggregateResult, runPipeline } from './helpers/aggregate';

// Sprint 10 (S10-B5, EP-34.US05.T01): reports by channel. A FIXED data set with the numbers worked out by hand; the pipelines run in test/helpers/aggregate.ts
// (no database). The same numbers are also recomputed from the rows here, so the report equals what the orders hold.

const { analyticsSchema, adminKpiSchema, ANALYTICS_SHIFTS_MAX: CONTRACT_SHIFTS_MAX } = unwrapCjs(contractsNs) as typeof contractsNs;

type Row = Record<string, any>;

const STORE = '65a000000000000000000011';
const OTHER = '65a000000000000000000012';
const NOW = new Date('2026-12-05T10:00:00.000Z');
const ALI = '65a0000000000000000000c1';
const SARA = '65a0000000000000000000c2';
const S1 = '65a0000000000000000000f1';
const S2 = '65a0000000000000000000f2';

let seq = 0;
function order(at: string, status: string, total: number, extra: Row = {}): Row {
  seq += 1;
  return { _id: '65a0000000000000000e' + String(seq).padStart(4, '0'), store: STORE, status, total, items: [], createdAt: new Date(at), ...extra };
}
const pos = (cashier: string, name: string, shift: string, register: string, method: string, tax: number): Row => ({
  channel: 'pos',
  paymentMethod: method,
  taxAmount: tax,
  posCashier: cashier,
  posShift: shift,
  posRegister: register,
  posReceipt: { storeName: 'Shop', cashierName: name },
});

function fixture(): Row[] {
  seq = 0;
  return [
    // Online. o5 is an order from before Sprint 10: no channel, no method (cash on delivery).
    order('2026-12-02T08:00:00.000Z', 'delivered', 2000, { channel: 'online', paymentMethod: 'cod', taxAmount: 0 }),
    order('2026-12-02T09:00:00.000Z', 'pending', 1500, { channel: 'online', paymentMethod: 'card', taxAmount: 100 }),
    order('2026-12-02T10:00:00.000Z', 'returned', 900, { channel: 'online', paymentMethod: 'cod', taxAmount: 0 }),
    order('2026-12-02T11:00:00.000Z', 'cancelled', 5000, { channel: 'online', paymentMethod: 'cod', taxAmount: 0 }),
    order('2026-12-02T12:00:00.000Z', 'confirmed', 1000, { taxAmount: 50 }),
    // The counter. p3 was voided (cancelled), p5 refunded in full (returned), p6 is before the period.
    order('2026-12-01T05:00:00.000Z', 'delivered', 1200, pos(ALI, 'Ali', S1, 'Till 1', 'cash', 120)),
    order('2026-12-01T06:00:00.000Z', 'delivered', 800, pos(ALI, 'Ali', S1, 'Till 1', 'card', 80)),
    order('2026-12-01T07:00:00.000Z', 'cancelled', 3000, pos(ALI, 'Ali', S1, 'Till 1', 'cash', 300)),
    order('2026-12-03T05:00:00.000Z', 'delivered', 500, pos(SARA, 'Sara', S2, 'Till 2', 'jazzcash', 0)),
    order('2026-12-03T04:00:00.000Z', 'returned', 700, pos(SARA, 'Sara', S2, 'Till 2', 'cash', 70)),
    order('2026-10-20T05:00:00.000Z', 'delivered', 400, pos(ALI, 'Ali', S1, 'Till 1', 'cash', 40)),
    // Another store's counter sale.
    order('2026-12-02T05:00:00.000Z', 'delivered', 9999, { ...pos(ALI, 'Ali', S1, 'Till 1', 'cash', 0), store: OTHER }),
  ];
}

let orders: Row[];
let restore: () => void = () => {};

const query = (value: () => unknown) => {
  const q: any = { select: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  orders = fixture();
  const O = Order as any;
  const D = DailyStat as any;
  const V = ProductDailyStat as any;
  const P = Product as any;
  const saved = { o: O.aggregate, d: D.find, v: V.aggregate, p: P.find };
  O.aggregate = (pipeline: Row[]) => aggregateResult(() => orders, pipeline);
  D.find = () => query(() => []);
  V.aggregate = async (pipeline: Row[]) => runPipeline([], pipeline);
  P.find = () => query(() => []);
  restore = () => {
    O.aggregate = saved.o;
    D.find = saved.d;
    V.aggregate = saved.v;
    P.find = saved.p;
  };
});
afterEach(() => restore());

test('seller analytics: sales by channel, payment method, cashier and shift equal the hand-worked numbers of the fixed data set', async () => {
  const out = await buildAnalytics(STORE, '7d', NOW);
  assert.equal(analyticsSchema.safeParse(out).success, true);
  assert.deepEqual(out.channels!.byChannel, [
    { channel: 'online', orders: 4, revenue: 4500, tax: 150 },
    { channel: 'pos', orders: 4, revenue: 2500, tax: 200 },
  ]);
  assert.deepEqual(out.channels!.byPaymentMethod, [
    { channel: 'online', method: 'cod', orders: 3, revenue: 3000, tax: 50 },
    { channel: 'online', method: 'card', orders: 1, revenue: 1500, tax: 100 },
    { channel: 'pos', method: 'cash', orders: 2, revenue: 1200, tax: 120 },
    { channel: 'pos', method: 'card', orders: 1, revenue: 800, tax: 80 },
    { channel: 'pos', method: 'jazzcash', orders: 1, revenue: 500, tax: 0 },
  ]);
  assert.deepEqual(out.channels!.byCashier, [
    { cashierId: ALI, name: 'Ali', orders: 2, revenue: 2000, tax: 200 },
    { cashierId: SARA, name: 'Sara', orders: 2, revenue: 500, tax: 0 },
  ]);
  assert.deepEqual(out.channels!.byShift, [
    // S2's first sale is the refunded one at 04:00: a shift starts with its first sale, whatever happened to it later.
    { shiftId: S2, register: 'Till 2', cashierName: 'Sara', firstSaleAt: '2026-12-03T04:00:00.000Z', orders: 2, revenue: 500, tax: 0 },
    { shiftId: S1, register: 'Till 1', cashierName: 'Ali', firstSaleAt: '2026-12-01T05:00:00.000Z', orders: 2, revenue: 2000, tax: 200 },
  ]);
});

test('seller analytics: every split adds up to the page totals, and to the same numbers recomputed from the orders', async () => {
  const out = await buildAnalytics(STORE, '7d', NOW);
  const channels = out.channels!;
  const sum = (rows: Array<{ orders: number; revenue: number; tax: number }>) =>
    rows.reduce((total, row) => ({ orders: total.orders + row.orders, revenue: total.revenue + row.revenue, tax: total.tax + row.tax }), { orders: 0, revenue: 0, tax: 0 });

  // The reference, straight from the rows.
  const since = new Date('2026-11-29T00:00:00.000Z');
  const inPeriod = orders.filter((row) => row.store === STORE && row.createdAt >= since && row.status !== 'cancelled');
  const ref = (rows: Row[]) => {
    const revenueRows = rows.filter((row) => row.status !== 'returned');
    return { orders: rows.length, revenue: revenueRows.reduce((t, r) => t + r.total, 0), tax: revenueRows.reduce((t, r) => t + (r.taxAmount ?? 0), 0) };
  };
  const posRows = inPeriod.filter((row) => row.channel === 'pos');
  assert.deepEqual(sum(channels.byChannel), ref(inPeriod));
  assert.deepEqual(sum(channels.byChannel.filter((row) => row.channel === 'pos')), ref(posRows));
  assert.equal(sum(channels.byChannel).orders, out.totalOrders);
  assert.equal(sum(channels.byChannel).revenue, out.revenue.daily.reduce((t, day) => t + day.amount, 0));
  assert.deepEqual(sum(channels.byPaymentMethod), sum(channels.byChannel));
  assert.deepEqual(sum(channels.byCashier), ref(posRows));
  assert.deepEqual(sum(channels.byShift), ref(posRows));
});

test('seller analytics: the newest shifts only, both channels always listed, an empty period is all zeros', async () => {
  assert.equal(ANALYTICS_SHIFTS_MAX, CONTRACT_SHIFTS_MAX);
  orders = Array.from({ length: ANALYTICS_SHIFTS_MAX + 5 }, (_, i) =>
    order(new Date(Date.UTC(2026, 11, 1, i)).toISOString(), 'delivered', 100, pos(ALI, 'Ali', '65a0000000000000000001' + String(i).padStart(2, '0'), 'Till 1', 'cash', 0)),
  );
  const out = await buildAnalytics(STORE, '7d', NOW);
  assert.equal(out.channels!.byShift.length, ANALYTICS_SHIFTS_MAX);
  assert.equal(out.channels!.byShift[0]!.firstSaleAt, new Date(Date.UTC(2026, 11, 1, ANALYTICS_SHIFTS_MAX + 4)).toISOString(), 'newest first');

  orders = [];
  const empty = await buildAnalytics(STORE, '7d', NOW);
  assert.deepEqual(empty.channels, {
    byChannel: [
      { channel: 'online', orders: 0, revenue: 0, tax: 0 },
      { channel: 'pos', orders: 0, revenue: 0, tax: 0 },
    ],
    byPaymentMethod: [],
    byCashier: [],
    byShift: [],
  });
  assert.deepEqual(channelSales(undefined), empty.channels);
});

test('admin KPI: orders and sales by channel per period from the orders (cancelled out, returned without sales); commission only from the ledger', async () => {
  const kpiOrders: Row[] = [
    order('2026-12-05T08:00:00.000Z', 'delivered', 2000, { channel: 'online' }),
    order('2026-12-05T09:00:00.000Z', 'delivered', 1200, { channel: 'pos' }),
    order('2026-12-05T09:30:00.000Z', 'cancelled', 3000, { channel: 'pos' }),
    order('2026-12-02T09:00:00.000Z', 'returned', 900, { channel: 'online' }),
    order('2026-12-01T09:00:00.000Z', 'delivered', 500, { channel: 'pos', store: OTHER }),
    order('2026-11-20T09:00:00.000Z', 'confirmed', 1000, {}),
    order('2026-10-01T09:00:00.000Z', 'delivered', 400, { channel: 'pos' }),
    order('2026-12-05T11:00:00.000Z', 'delivered', 777, { channel: 'pos' }),
  ];
  const O = Order as any;
  const C = CommissionEntry as any;
  const S = Store as any;
  const Sub = Subscription as any;
  const U = User as any;
  const saved = { agg: O.aggregate, count: O.countDocuments, c: C.aggregate, s: S.find, sub: Sub.aggregate, u: U.countDocuments };
  // The ledger has online orders only: one card order of Rs. 2,000 at 4%.
  O.aggregate = async (pipeline: Row[]) => (pipeline[1]?.$group?._id?.channel ? runPipeline(kpiOrders, pipeline) : []);
  O.countDocuments = async () => 0;
  C.aggregate = async (pipeline: Row[]) => (pipeline[0]?.$match?.settledAt === null || pipeline.some((stage) => stage.$limit) ? [] : [{ _id: 'card', sales: 2000, effect: -80, orders: 1 }]);
  S.find = () => query(() => []);
  Sub.aggregate = async () => [];
  U.countDocuments = async () => 0;
  try {
    const kpi = await buildKpi(NOW);
    assert.equal(adminKpiSchema.safeParse(kpi).success, true);
    assert.deepEqual(kpi.channelsByPeriod, {
      today: { online: { orders: 1, sales: 2000 }, pos: { orders: 1, sales: 1200 } },
      last7: { online: { orders: 2, sales: 2000 }, pos: { orders: 2, sales: 1700 } },
      last30: { online: { orders: 3, sales: 3000 }, pos: { orders: 2, sales: 1700 } },
    });
    // The 11:00 sale is after "now": no period reads the future.
    assert.equal(kpi.periods.today.commission, 80);
    assert.equal(kpi.periods.today.gatewaySales + kpi.periods.today.codOrderValue, 2000, 'the counter sales are in the channel split, never in the commission figures');
  } finally {
    O.aggregate = saved.agg;
    O.countDocuments = saved.count;
    C.aggregate = saved.c;
    S.find = saved.s;
    Sub.aggregate = saved.sub;
    U.countDocuments = saved.u;
  }
});

test('admin KPI: the channel pipeline and its reader', () => {
  const pipeline = channelPipeline(new Date('2026-12-01T00:00:00.000Z'), NOW);
  assert.deepEqual(pipeline[0], { $match: { createdAt: { $gte: new Date('2026-12-01T00:00:00.000Z'), $lte: NOW }, status: { $ne: 'cancelled' } } });
  assert.deepEqual(toChannelSplit([{ _id: 'pending', count: 4 }, { _id: { channel: 'pos', status: 'cancelled' }, orders: 3, sales: 900 }, null]), {
    online: { orders: 0, sales: 0 },
    pos: { orders: 0, sales: 0 },
  });
  assert.deepEqual(toChannelSplit([{ _id: { channel: 'weird', status: 'delivered' }, orders: 1, sales: 10 }]).online, { orders: 1, sales: 10 }, 'an unknown channel is online');
});

test('a counter sale never writes commission: the POS sale and refund code does not touch the commission ledger', () => {
  for (const file of ['pos-sales.ts', 'pos-shifts.ts', 'pos-counter.ts']) {
    const source = readFileSync(join(process.cwd(), 'src', 'lib', file), 'utf8');
    assert.doesNotMatch(source, /CommissionEntry|recordCommission|commissionFor/, file);
  }
});
