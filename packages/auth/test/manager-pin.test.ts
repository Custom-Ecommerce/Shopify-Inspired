import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PIN_ATTEMPTS,
  PIN_ACTIONS,
  PIN_LOCK_DURATION_MS,
  hashManagerPin,
  isPinAction,
  isPinApproverRole,
  isPinLocked,
  isValidManagerPin,
  recordPinFailure,
  recordPinSuccess,
  verifyManagerPin,
} from '../src/manager-pin';
import { sellerCan } from '../src/seller-capabilities';

// Sprint 10 (EP-34.US02.T02, D-124): the manager PIN. Hash only, constant-time compare, lockout like the login limiter.

test('a PIN is 4 to 6 digits, nothing else', () => {
  for (const pin of ['1234', '12345', '123456', '0000']) assert.equal(isValidManagerPin(pin), true, pin);
  for (const pin of ['123', '1234567', '12a4', ' 1234', '1234 ', '', '١٢٣٤', 1234, null, undefined]) assert.equal(isValidManagerPin(pin), false, String(pin));
});

test('only the hash is stored: salted, never the PIN, and two hashes of one PIN differ', async () => {
  const one = await hashManagerPin('4826');
  const two = await hashManagerPin('4826');
  assert.notEqual(one, two);
  assert.doesNotMatch(one, /4826/);
  assert.match(one, /^scrypt1\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  await assert.rejects(() => hashManagerPin('12'), /4 to 6 digits/);
});

test('verify: the right PIN passes, a wrong one or a damaged hash fails without throwing', async () => {
  const stored = await hashManagerPin('905731');
  assert.equal(await verifyManagerPin('905731', stored), true);
  assert.equal(await verifyManagerPin('905732', stored), false);
  assert.equal(await verifyManagerPin('9057', stored), false);
  for (const bad of ['', 'scrypt1$zz$zz', 'bcrypt$ab$cd', stored.slice(0, -2), null, undefined, 42]) assert.equal(await verifyManagerPin('905731', bad), false, String(bad));
  assert.equal(await verifyManagerPin('abc', stored), false);
});

test('lockout: 5 wrong PINs in a row lock it for 15 minutes; a success resets; after the lock the count starts again', () => {
  const now = new Date('2026-12-05T10:00:00.000Z');
  let state = recordPinSuccess();
  for (let i = 1; i < MAX_PIN_ATTEMPTS; i += 1) {
    state = recordPinFailure(state, now);
    assert.equal(state.failedAttempts, i);
    assert.equal(isPinLocked(state, now), false);
  }
  state = recordPinFailure(state, now);
  assert.equal(isPinLocked(state, now), true);
  assert.equal(state.lockedUntil?.getTime(), now.getTime() + PIN_LOCK_DURATION_MS);
  assert.deepEqual(recordPinFailure(state, new Date(now.getTime() + 1000)), state, 'a try while locked changes nothing');
  const later = new Date(now.getTime() + PIN_LOCK_DURATION_MS + 1);
  assert.equal(isPinLocked(state, later), false);
  assert.deepEqual(recordPinFailure(state, later), { failedAttempts: 1, lockedUntil: null });
  assert.deepEqual(recordPinSuccess(), { failedAttempts: 0, lockedUntil: null });
});

test('approvers are the owner and a manager; the actions are refund, void, discount over the limit and price override', () => {
  assert.deepEqual(['owner', 'manager', 'staff', 'support', 'cashier', undefined].map(isPinApproverRole), [true, true, false, false, false, false]);
  assert.deepEqual([...PIN_ACTIONS], ['refund', 'void', 'discount_over_limit', 'price_override']);
  assert.equal(isPinAction('refund'), true);
  assert.equal(isPinAction('delete_everything'), false);
});

test('the cashier: sells, reads products and stock, its own shift and receipts; never refunds, settings, earnings, team, API keys or export', () => {
  for (const capability of ['pos.sell', 'pos.shift', 'pos.receipts', 'products.read', 'inventory.read', 'store.view', 'alerts.read']) assert.equal(sellerCan('cashier', capability), true, capability);
  for (const capability of ['pos.approve', 'pos.shifts.manage', 'returns.refund', 'orders.write', 'products.write', 'inventory.write', 'settings.read', 'settings.write', 'settings.tax', 'earnings.read', 'team.manage', 'api_keys.manage', 'customers.export', 'customers.read', 'discounts.write']) {
    assert.equal(sellerCan('cashier', capability), false, capability);
  }
  for (const role of ['owner', 'manager']) for (const capability of ['pos.sell', 'pos.approve', 'pos.shifts.manage']) assert.equal(sellerCan(role, capability), true, role + ' ' + capability);
  for (const role of ['staff', 'support']) assert.equal(sellerCan(role, 'pos.sell'), false, role);
});
