import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminKpiSchema, analyticsChannelSalesSchema, SALES_REPORT_COLUMNS, salesReportQuerySchema } from '../src/index';

// Sprint 10 (S10-B5, EP-34.US05.T01): the wire shapes of the reports by channel.

test('the sales report query takes a channel and the counter payment methods; anything else is refused on its field', () => {
  assert.deepEqual(salesReportQuerySchema.parse({ channel: 'pos', method: 'jazzcash' }), { channel: 'pos', method: 'jazzcash' });
  assert.deepEqual(salesReportQuerySchema.parse({ method: 'cod' }), { method: 'cod' });
  for (const [query, field] of [[{ channel: 'shop' }, 'channel'], [{ method: 'bank' }, 'method']] as const) {
    const result = salesReportQuerySchema.safeParse(query);
    assert.equal(result.success, false);
    assert.deepEqual(result.error!.issues[0]!.path, [field]);
  }
});

test('the six channel columns come after the Sprint 8 columns, which keep their places', () => {
  assert.deepEqual(SALES_REPORT_COLUMNS.slice(0, 10), ['Order number', 'Date (ISO)', 'Status', 'Payment method', 'Subtotal', 'Discount', 'Delivery', 'Tax', 'Total', 'Commission']);
  assert.deepEqual(SALES_REPORT_COLUMNS.slice(10), ['Channel', 'Receipt number', 'Cashier', 'Register', 'Shift opened (ISO)', 'Payments']);
});

test('the channel sales and the admin channel split are whole rupees; both are optional for an older backend', () => {
  const figures = { orders: 1, revenue: 100, tax: 0 };
  const sales = {
    byChannel: [{ channel: 'online', ...figures }, { channel: 'pos', ...figures }],
    byPaymentMethod: [{ channel: 'pos', method: 'cash', ...figures }],
    byCashier: [{ cashierId: 'c1', name: 'Ali', ...figures }],
    byShift: [{ shiftId: 's1', register: 'Till 1', cashierName: 'Ali', firstSaleAt: '2026-12-01T05:00:00.000Z', ...figures }],
  };
  assert.equal(analyticsChannelSalesSchema.safeParse(sales).success, true);
  assert.equal(analyticsChannelSalesSchema.safeParse({ ...sales, byChannel: [{ channel: 'online', ...figures, revenue: 10.5 }] }).success, false);
  assert.equal(analyticsChannelSalesSchema.safeParse({ ...sales, byChannel: [{ channel: 'kiosk', ...figures }] }).success, false);

  const period = { gatewaySales: 0, commission: 0, gatewayOrders: 0, codOrderValue: 0, codOrders: 0 };
  const kpi = {
    periods: { today: period, last7: period, last30: period },
    ordersByPeriod: { today: 0, last7: 0, last30: 0 },
    unsettledBalance: 0,
    ordersByStatus: { pending: 0, confirmed: 0, processing: 0, dispatched: 0, delivered: 0, cancelled: 0, returned: 0 },
    sellersByPlan: [],
    topStores: [],
  };
  assert.equal(adminKpiSchema.safeParse(kpi).success, true, 'no split from an older seller backend');
  const split = { online: { orders: 2, sales: 2000 }, pos: { orders: 1, sales: 1200 } };
  assert.equal(adminKpiSchema.safeParse({ ...kpi, channelsByPeriod: { today: split, last7: split, last30: split } }).success, true);
  assert.equal(adminKpiSchema.safeParse({ ...kpi, channelsByPeriod: { today: split, last7: split, last30: { ...split, pos: { orders: -1, sales: 0 } } } }).success, false);
});
