import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Order, PosManagerPin, PosShift, StoreMember } from '../src';

// Sprint 10 (EP-34.US02, D-124): the manager PIN and the cash shift models. Validates documents in memory; no database connection.

const STORE = '65a000000000000000000011';
const USER = '65a000000000000000000001';
const HASH = 'scrypt1$' + 'a'.repeat(32) + '$' + 'b'.repeat(64);

test('a PIN row holds only a hash (never readable by default), its lock state and a revision', () => {
  const row = new PosManagerPin({ store: STORE, user: USER, pinHash: HASH });
  assert.equal(row.validateSync(), undefined);
  assert.equal(row.failedAttempts, 0);
  assert.equal(row.lockedUntil, null);
  assert.notEqual(new PosManagerPin({ store: STORE, user: USER, pinHash: '1234' }).validateSync(), undefined, 'a plain PIN is never accepted as the hash');
  assert.equal((PosManagerPin.schema.path('pinHash') as unknown as { options: { select?: boolean } }).options.select, false);
  assert.ok(!Object.keys(PosManagerPin.schema.paths).some((path) => path === 'pin'), 'there is no field for the PIN itself');
});

test('one PIN per person per store', () => {
  const indexes = PosManagerPin.schema.indexes();
  assert.ok(indexes.some(([key, options]) => JSON.stringify(key) === JSON.stringify({ store: 1, user: 1 }) && (options as { unique?: boolean }).unique === true));
  assert.equal(PosManagerPin.collection.name, 'posmanagerpins');
});

test('a shift opens with whole-rupee starting cash; amounts are whole rupees and never negative (the difference may be)', () => {
  const shift = new PosShift({ store: STORE, cashier: USER, register: 'Till 1', startingCash: 5000, openedAt: new Date() });
  assert.equal(shift.validateSync(), undefined);
  assert.equal(shift.status, 'open');
  assert.equal(shift.forceClosed, false);
  assert.notEqual(new PosShift({ store: STORE, cashier: USER, register: 'Till 1', startingCash: 10.5, openedAt: new Date() }).validateSync(), undefined);
  assert.notEqual(new PosShift({ store: STORE, cashier: USER, register: 'Till 1', startingCash: -1, openedAt: new Date() }).validateSync(), undefined);
  const closed = new PosShift({ store: STORE, cashier: USER, register: 'Till 1', startingCash: 5000, openedAt: new Date(), status: 'closed', countedCash: 7400, cashSales: 2500, expectedCash: 7500, difference: -100 });
  assert.equal(closed.validateSync(), undefined);
  assert.notEqual(new PosShift({ store: STORE, cashier: USER, register: 'Till 1', startingCash: 0, openedAt: new Date(), status: 'paused' }).validateSync(), undefined);
});

test('one open shift per cashier and per register: unique PARTIAL indexes on the open status', () => {
  const indexes = PosShift.schema.indexes().map(([key, options]) => ({ key, ...(options as Record<string, unknown>) }));
  const named = (name: string) => indexes.find((index) => index.name === name);
  assert.deepEqual(named('store_cashier_open_unique')?.key, { store: 1, cashier: 1 });
  assert.deepEqual(named('store_cashier_open_unique')?.partialFilterExpression, { status: 'open' });
  assert.equal(named('store_cashier_open_unique')?.unique, true);
  assert.deepEqual(named('store_register_open_unique')?.key, { store: 1, register: 1 });
  assert.deepEqual(named('store_register_open_unique')?.partialFilterExpression, { status: 'open' });
  assert.equal(named('store_register_open_unique')?.unique, true);
  assert.deepEqual(named('store_openedAt')?.key, { store: 1, openedAt: -1 });
});

test('a POS order can name its shift; an online order has none and still validates', () => {
  const base = { store: STORE, orderId: 'ORD-ABCD2345', items: [{ productId: 'p1', variantId: 'v1', productTitle: 'Chai', variantTitle: 'Default', unitPrice: 200, quantity: 1 }] };
  assert.equal(new Order(base).posShift, undefined);
  assert.equal(new Order({ ...base, channel: 'pos', paymentMethod: 'cash', posShift: '65a0000000000000000000f1' }).validateSync(), undefined);
  const index = Order.schema.indexes().find(([, options]) => (options as { name?: string }).name === 'store_posShift');
  assert.equal((index?.[1] as { name?: string }).name, 'store_posShift');
  assert.deepEqual((index?.[1] as { partialFilterExpression?: unknown }).partialFilterExpression, { posShift: { $exists: true } });
  assert.deepEqual(index?.[0], { store: 1, posShift: 1 });
});

test('a cashier can be a store member', () => {
  assert.equal(new StoreMember({ store: STORE, email: 'counter@shop.pk', role: 'cashier', status: 'invited', invitedBy: USER }).validateSync(), undefined);
});
