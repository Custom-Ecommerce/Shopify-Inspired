import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POS_SETTINGS,
  managerApprovalSchema,
  managerPinSetRequestSchema,
  POS_DISCOUNT_LIMIT_DEFAULT,
  posShiftCloseRequestSchema,
  posShiftOpenRequestSchema,
  resolvePosSettings,
  shiftCashSummary,
  storePosUpdateSchema,
  storeSettingsUpdateSchema,
  teamInviteRequestSchema,
} from '../src';

// Sprint 10 (EP-34.US02, D-124): cashier settings, manager PIN bodies, cash shifts.

test('the cashier settings: discount limit 0 to 100 whole percent (default 5), receipt texts plain and length limited', () => {
  assert.equal(POS_DISCOUNT_LIMIT_DEFAULT, 5);
  assert.deepEqual({ ...DEFAULT_POS_SETTINGS }, { cashierDiscountLimitPercent: 5, receiptHeader: null, receiptFooter: null, receiptStoreName: null });
  assert.equal(storePosUpdateSchema.safeParse({ cashierDiscountLimitPercent: 10 }).success, true);
  for (const bad of [-1, 101, 2.5, '5']) assert.equal(storePosUpdateSchema.safeParse({ cashierDiscountLimitPercent: bad }).success, false, String(bad));
  const parsed = storePosUpdateSchema.parse({ receiptHeader: '  Shukriya!\r\nPhir aayen\u0007 ', receiptFooter: '', receiptStoreName: ' Chai \n Wala ' });
  assert.deepEqual(parsed, { receiptHeader: 'Shukriya!\nPhir aayen', receiptFooter: null, receiptStoreName: 'Chai Wala' });
  assert.equal(storePosUpdateSchema.safeParse({ receiptHeader: '<script>x</script>' }).success, false);
  assert.equal(storePosUpdateSchema.safeParse({ receiptFooter: 'x'.repeat(201) }).success, false);
  assert.equal(storePosUpdateSchema.safeParse({ printer: 'usb' }).success, false, 'strict');
  assert.equal(storeSettingsUpdateSchema.safeParse({ pos: { cashierDiscountLimitPercent: 0 } }).success, true, 'pos is a settings group');
});

test('a stored POS setting that does not pass its rule reads as the default', () => {
  assert.deepEqual(resolvePosSettings(undefined), { ...DEFAULT_POS_SETTINGS });
  assert.deepEqual(resolvePosSettings({ cashierDiscountLimitPercent: 500, receiptHeader: '<b>hi</b>', receiptFooter: 'Thanks' }), {
    cashierDiscountLimitPercent: 5,
    receiptHeader: null,
    receiptFooter: 'Thanks',
    receiptStoreName: null,
  });
  assert.equal(resolvePosSettings({ cashierDiscountLimitPercent: 0 }).cashierDiscountLimitPercent, 0, '0 is a real limit: every discount needs a PIN');
});

test('the PIN bodies: 4 to 6 digits only, strict', () => {
  assert.equal(managerPinSetRequestSchema.safeParse({ pin: '1234' }).success, true);
  for (const pin of ['123', '1234567', '12a4', 1234]) assert.equal(managerPinSetRequestSchema.safeParse({ pin }).success, false, String(pin));
  assert.equal(managerPinSetRequestSchema.safeParse({ pin: '1234', role: 'owner' }).success, false);
  assert.equal(managerApprovalSchema.safeParse({ approverId: '65a000000000000000000001', pin: '908070' }).success, true);
  assert.equal(managerApprovalSchema.safeParse({ approverId: 'me', pin: '908070' }).success, false);
});

test('a shift opens with a register and whole-rupee starting cash, and closes with counted cash and the revision read', () => {
  assert.deepEqual(posShiftOpenRequestSchema.parse({ register: ' Till 1 ', startingCash: 5000 }), { register: 'Till 1', startingCash: 5000 });
  for (const bad of [{ register: '', startingCash: 0 }, { register: 'A', startingCash: -1 }, { register: 'A', startingCash: 10.5 }, { register: '<x>', startingCash: 0 }, { register: 'A', startingCash: 0, cashier: 'x' }]) {
    assert.equal(posShiftOpenRequestSchema.safeParse(bad).success, false, JSON.stringify(bad));
  }
  assert.equal(posShiftCloseRequestSchema.safeParse({ countedCash: 7400, revision: 0 }).success, true);
  assert.equal(posShiftCloseRequestSchema.safeParse({ countedCash: 7400, revision: 0, reason: 'Cashier went home' }).success, true);
  assert.equal(posShiftCloseRequestSchema.safeParse({ countedCash: 7400 }).success, false, 'the revision is required');
});

test('expected cash is starting cash plus cash sales; the difference is counted minus expected', () => {
  assert.deepEqual(shiftCashSummary(5000, 2500, 7400), { expectedCash: 7500, difference: -100 });
  assert.deepEqual(shiftCashSummary(0, 0, 0), { expectedCash: 0, difference: 0 });
  assert.deepEqual(shiftCashSummary(1000, 300, 1350), { expectedCash: 1300, difference: 50 });
});

test('a cashier is invited like every staff role', () => {
  assert.equal(teamInviteRequestSchema.safeParse({ email: 'counter@shop.pk', role: 'cashier' }).success, true);
});
