import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Order, ORDER_CHANNEL_VALUES, ORDER_PAYMENT_METHODS, POS_ORDER_PAYMENT_METHODS, Product, PRODUCT_CHANNEL_VALUES } from '../src';

// Sprint 10 (EP-34.US01, D-121): the channel fields of products and orders. Validates documents in memory; no database connection.

const STORE = '65a000000000000000000011';
const CATEGORY = '65a000000000000000000022';

function product(overrides: Record<string, unknown> = {}) {
  return new Product({ store: STORE, title: 'Chai cup', slug: 'chai-cup', categories: [CATEGORY], variants: [{ title: 'Default', price: 500, stockQuantity: 3 }], ...overrides });
}

function order(overrides: Record<string, unknown> = {}) {
  return new Order({
    store: STORE,
    orderId: 'ORD-ABCD2345',
    items: [{ productId: 'p1', variantId: 'v1', productTitle: 'Shirt', variantTitle: 'Default', unitPrice: 1200, quantity: 2 }],
    ...overrides,
  });
}

test('the product channel values are online, pos and both', () => {
  assert.deepEqual([...PRODUCT_CHANNEL_VALUES], ['online', 'pos', 'both']);
});

test('a new product without a channel is live online; pos and both are accepted; anything else is refused', () => {
  const plain = product();
  assert.equal(plain.validateSync(), undefined);
  assert.equal(plain.channels, 'online');
  for (const channels of ['pos', 'both', 'online']) assert.equal(product({ channels }).validateSync(), undefined, channels);
  assert.notEqual(product({ channels: 'shop' }).validateSync(), undefined);
});

test('one stock pool: the channel adds no second stock counter', () => {
  const doc = product({ channels: 'both' });
  assert.equal(doc.variants[0]!.stockQuantity, 3);
  const paths = Object.keys(Product.schema.paths).concat(Object.keys((Product.schema.path('variants') as unknown as { schema: { paths: object } }).schema.paths));
  // The stock-related paths are the ones that existed before Sprint 10: the shared count, its warning level, and the seller's hide flag. Nothing per channel.
  assert.deepEqual(paths.filter((path) => /stock/i.test(path)).sort(), ['hideWhenOutOfStock', 'lowStockThreshold', 'stockQuantity']);
  assert.deepEqual(paths.filter((path) => /^pos[A-Z_]|Pos[A-Z_]|[oO]nline|[cC]hannel/.test(path)), ['channels'], 'no per-channel field besides the channel itself');
});

test('an old order without channel or payment method still validates and has no channel written', () => {
  const doc = order();
  assert.equal(doc.validateSync(), undefined);
  assert.equal(doc.channel, undefined);
});

test('the order channel is online or pos', () => {
  assert.deepEqual([...ORDER_CHANNEL_VALUES], ['online', 'pos']);
  assert.equal(order({ channel: 'pos', paymentMethod: 'cash' }).validateSync(), undefined);
  assert.equal(order({ channel: 'online', paymentMethod: 'cod' }).validateSync(), undefined);
  assert.notEqual(order({ channel: 'phone' }).validateSync(), undefined);
});

test('a POS order takes the POS payment methods; an online order keeps cod and card', () => {
  assert.deepEqual([...POS_ORDER_PAYMENT_METHODS], ['cash', 'card', 'jazzcash', 'easypaisa', 'other']);
  assert.deepEqual([...ORDER_PAYMENT_METHODS], ['cod', 'card']);
  for (const method of POS_ORDER_PAYMENT_METHODS) assert.equal(order({ channel: 'pos', paymentMethod: method }).validateSync(), undefined, method);
  assert.notEqual(order({ channel: 'pos', paymentMethod: 'cod' }).validateSync(), undefined, 'cash on delivery is not a counter payment');
  for (const method of ['cash', 'jazzcash', 'easypaisa', 'other']) {
    assert.notEqual(order({ paymentMethod: method }).validateSync(), undefined, method + ' is not an online method (no channel = online)');
    assert.notEqual(order({ channel: 'online', paymentMethod: method }).validateSync(), undefined, method);
  }
  assert.equal(order({ channel: 'pos' }).validateSync(), undefined, 'the method may still be missing');
});
