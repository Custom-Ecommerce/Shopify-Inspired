import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isSoldAtPos,
  isSoldOnline,
  ONLINE_CHANNEL_FILTER,
  orderChannelOf,
  paymentMethodFitsChannel,
  POS_CHANNEL_FILTER,
  POS_PAYMENT_METHODS,
  posPaymentMethodSchema,
  productChannelsOf,
  productCreateRequestSchema,
  productUpdateRequestSchema,
} from '../src';

// Sprint 10 (EP-34.US01, D-121): the sales channels of products and orders.

const CATEGORY = '65a000000000000000000022';

test('a missing or unknown product channel reads as online (every product before Sprint 10)', () => {
  assert.equal(productChannelsOf(undefined), 'online');
  assert.equal(productChannelsOf(null), 'online');
  assert.equal(productChannelsOf('shop'), 'online');
  assert.equal(productChannelsOf('pos'), 'pos');
  assert.equal(productChannelsOf('both'), 'both');
});

test('online shows online and both; POS sells pos and both', () => {
  assert.deepEqual([undefined, 'online', 'both', 'pos'].map(isSoldOnline), [true, true, true, false]);
  assert.deepEqual([undefined, 'online', 'both', 'pos'].map(isSoldAtPos), [false, false, true, true]);
});

test('the database filters match the same rule: "not pos" online (a missing value included), "pos or both" at the counter', () => {
  assert.deepEqual(ONLINE_CHANNEL_FILTER, { channels: { $ne: 'pos' } });
  assert.deepEqual(POS_CHANNEL_FILTER, { channels: { $in: ['pos', 'both'] } });
  assert.ok(Object.isFrozen(ONLINE_CHANNEL_FILTER) && Object.isFrozen(POS_CHANNEL_FILTER));
});

test('create and update accept channels, refuse other values, and leave it out when not sent', () => {
  const base = { title: 'Chai cup', categories: [CATEGORY], price: 500 };
  assert.equal(productCreateRequestSchema.parse(base).channels, undefined, 'not sent: the backend writes online');
  for (const channels of ['online', 'pos', 'both']) assert.equal(productCreateRequestSchema.parse({ ...base, channels }).channels, channels);
  assert.equal(productCreateRequestSchema.safeParse({ ...base, channels: 'shop' }).success, false);
  assert.equal(productUpdateRequestSchema.parse({ channels: 'pos' }).channels, 'pos', 'a channel alone is a valid update');
  assert.equal(productUpdateRequestSchema.safeParse({ channels: 'everywhere' }).success, false);
});

test('a missing or unknown order channel reads as online', () => {
  assert.equal(orderChannelOf(undefined), 'online');
  assert.equal(orderChannelOf('online'), 'online');
  assert.equal(orderChannelOf('pos'), 'pos');
  assert.equal(orderChannelOf('anything'), 'online');
});

test('POS payment methods are cash, card, jazzcash, easypaisa and other; online keeps cod and card', () => {
  assert.deepEqual([...POS_PAYMENT_METHODS], ['cash', 'card', 'jazzcash', 'easypaisa', 'other']);
  assert.equal(posPaymentMethodSchema.safeParse('cod').success, false);
  for (const method of POS_PAYMENT_METHODS) assert.equal(paymentMethodFitsChannel('pos', method), true, method);
  assert.equal(paymentMethodFitsChannel('pos', 'cod'), false);
  assert.equal(paymentMethodFitsChannel(undefined, 'cod'), true);
  assert.equal(paymentMethodFitsChannel('online', 'card'), true);
  assert.equal(paymentMethodFitsChannel('online', 'cash'), false);
  assert.equal(paymentMethodFitsChannel(undefined, 'jazzcash'), false);
  assert.equal(paymentMethodFitsChannel('pos', null), true, 'a missing method is allowed');
});
