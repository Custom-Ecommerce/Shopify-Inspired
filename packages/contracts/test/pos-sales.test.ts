import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatReceiptNumber,
  pakistanDayOf,
  posDiscountAmount,
  posDiscountNeedsApproval,
  posPaymentSummary,
  posReceiptText,
  posRefundRequestSchema,
  posSaleRequestSchema,
  posVoidRequestSchema,
  posWhatsappUrl,
  registerCodeOf,
  shiftCashSummary,
  type PosReceipt,
} from '../src';

// Sprint 10 (EP-34.US03, S10-B3): the counter sale wire shapes and the pure money rules (the POS screen of S10-B4 uses the same functions).

const P = '65a0000000000000000000a1';
const V = '65a0000000000000000000b1';
const M = '65a000000000000000000002';

test('a sale body: a tampered unitPrice on a line is stripped, never read; lines, payments and the phone are checked', () => {
  const parsed = posSaleRequestSchema.parse({ lines: [{ productId: P, variantId: V, qty: 2, unitPrice: 1, price: 1 }], payments: [{ method: 'cash', amount: 500 }], customerPhone: '' });
  assert.deepEqual(parsed.lines, [{ productId: P, variantId: V, qty: 2 }]);
  assert.equal(parsed.customerPhone, null);
  assert.equal(posSaleRequestSchema.safeParse({ lines: [], payments: [{ method: 'cash', amount: 1 }] }).success, false);
  assert.equal(posSaleRequestSchema.safeParse({ lines: [{ productId: P, variantId: V, qty: 1.5 }], payments: [{ method: 'cash', amount: 1 }] }).success, false);
  assert.equal(posSaleRequestSchema.safeParse({ lines: [{ productId: P, variantId: V, qty: 1 }], payments: [{ method: 'cod', amount: 1 }] }).success, false, 'cash on delivery is not a counter payment');
  assert.equal(posSaleRequestSchema.safeParse({ lines: [{ productId: P, variantId: V, qty: 1 }], payments: [{ method: 'cash', amount: 10.5 }] }).success, false, 'whole rupees');
  assert.equal(posSaleRequestSchema.safeParse({ lines: [{ productId: P, variantId: V, qty: 1 }], payments: [{ method: 'cash', amount: 1 }], total: 1 }).success, false, 'the body is strict: no client total');
  assert.equal(posSaleRequestSchema.safeParse({ lines: [{ productId: P, variantId: V, qty: 1 }], payments: [{ method: 'cash', amount: 1 }], discount: { type: 'percent', value: 101 } }).success, false);
  assert.equal(posSaleRequestSchema.safeParse({ lines: [{ productId: P, variantId: V, qty: 1 }], payments: [{ method: 'cash', amount: 1 }], approval: { approverId: M, pin: '12' } }).success, false);
});

test('the discount in rupees, and when it needs a manager PIN (above the cashier limit percent of the subtotal)', () => {
  assert.equal(posDiscountAmount(2000, { type: 'percent', value: 5 }), 100);
  assert.equal(posDiscountAmount(999, { type: 'percent', value: 5 }), 50, 'rounded to the nearest rupee');
  assert.equal(posDiscountAmount(500, { type: 'amount', value: 900 }), 500, 'never more than the subtotal');
  assert.equal(posDiscountAmount(500, null), 0);
  assert.equal(posDiscountNeedsApproval(2000, 100, 5), false, 'exactly the limit');
  assert.equal(posDiscountNeedsApproval(2000, 101, 5), true);
  assert.equal(posDiscountNeedsApproval(2000, 0, 0), false);
  assert.equal(posDiscountNeedsApproval(2000, 1, 0), true, 'a limit of 0 means every discount needs a PIN');
});

test('split payments: the change comes out of the cash; short and non-cash over the total are refused; the drawer keeps cash minus change', () => {
  assert.deepEqual(posPaymentSummary(2500, [{ method: 'card', amount: 2000 }, { method: 'cash', amount: 1000 }]), { paid: 3000, change: 500, cashNet: 500, primaryMethod: 'card' });
  assert.deepEqual(posPaymentSummary(1000, [{ method: 'cash', amount: 1000 }]), { paid: 1000, change: 0, cashNet: 1000, primaryMethod: 'cash' });
  assert.deepEqual(posPaymentSummary(1000, [{ method: 'cash', amount: 999 }]), { problem: 'short' });
  assert.deepEqual(posPaymentSummary(1000, [{ method: 'card', amount: 1200 }]), { problem: 'non_cash_over' });
  assert.deepEqual(posPaymentSummary(1000, [{ method: 'jazzcash', amount: 500 }, { method: 'easypaisa', amount: 500 }]), { paid: 1000, change: 0, cashNet: 0, primaryMethod: 'jazzcash' }, 'a tie goes to the first');
});

test('receipt numbers: the register code is its letters and digits in capitals; the sequence has six digits or more', () => {
  assert.equal(registerCodeOf('Till 1'), 'TILL1');
  assert.equal(registerCodeOf('r-1'), 'R1');
  assert.equal(registerCodeOf('Counter_Front_Door'), 'COUNTERF', 'at most 8');
  assert.equal(registerCodeOf('کاؤنٹر'), 'R', 'a name with no latin letter or digit');
  assert.equal(formatReceiptNumber('R1', 123), 'POS-R1-000123');
  assert.equal(formatReceiptNumber('R1', 1234567), 'POS-R1-1234567');
});

test('the void day is the Pakistan day (UTC+5): 23:30 UTC is already the next day in Lahore', () => {
  assert.equal(pakistanDayOf(new Date('2026-12-05T18:59:00Z')), '2026-12-05');
  assert.equal(pakistanDayOf(new Date('2026-12-05T19:00:00Z')), '2026-12-06');
});

test('void and refund bodies need a manager approval; a refund line is restocked unless it says no', () => {
  assert.equal(posVoidRequestSchema.safeParse({ reason: 'wrong item' }).success, false);
  assert.equal(posVoidRequestSchema.safeParse({ approval: { approverId: M, pin: '4829' }, reason: 'x' }).success, false, 'a reason of at least 3 characters');
  assert.equal(posVoidRequestSchema.safeParse({ approval: { approverId: M, pin: '4829' }, reason: '<b>no</b>' }).success, false);
  const refund = posRefundRequestSchema.parse({ items: [{ productId: P, variantId: V, quantity: 1 }], method: 'cash', approval: { approverId: M, pin: '482915' } });
  assert.equal(refund.items[0]!.restock, true);
  assert.equal(refund.reason, 'other');
  assert.equal(posRefundRequestSchema.safeParse({ items: [{ productId: P, variantId: V, quantity: 1 }], method: 'card', approval: { approverId: M, pin: '482915' } }).success, false, 'a card refund goes back by bank, wallet or cash');
  assert.equal(posRefundRequestSchema.safeParse({ items: [{ productId: P, variantId: V, quantity: 1, amount: 9 }], method: 'cash', approval: { approverId: M, pin: '482915' } }).success, false, 'no client amount');
});

const RECEIPT: PosReceipt = {
  receiptNumber: 'POS-TILL1-000042',
  orderId: 'ORD-7KQ4M2XA',
  saleId: '65a0000000000000000000c1',
  storeName: 'Rang Bazaar',
  header: 'Main Boulevard, Lahore',
  footer: 'Thank you!',
  register: 'Till 1',
  cashierName: 'Ayesha',
  issuedAt: '2026-12-05T10:00:00.000Z',
  lines: [
    { title: 'Shirt', variantTitle: 'Large', sku: 'SH-L', qty: 2, unitPrice: 1000, lineTotal: 2000 },
    { title: 'Mug', variantTitle: 'Default', sku: null, qty: 1, unitPrice: 450, lineTotal: 450 },
  ],
  subtotal: 2450,
  discount: 50,
  taxLabel: 'GST',
  taxMode: 'exclusive',
  taxRatePercent: 17,
  taxAmount: 408,
  total: 2808,
  payments: [{ method: 'cash', label: 'Cash', amount: 3000 }],
  paid: 3000,
  change: 192,
  customerPhone: '+923001234567',
  voided: false,
  refunded: 0,
};

test('the receipt text (WhatsApp): store, number, lines, discount, tax, total, payments, change, footer; the link opens the sale\'s number or none', () => {
  const text = posReceiptText(RECEIPT);
  for (const part of ['Rang Bazaar', 'Main Boulevard, Lahore', 'Receipt POS-TILL1-000042', '2 x Shirt (Large)  Rs. 2,000', '1 x Mug  Rs. 450', 'Discount -Rs. 50', 'GST Rs. 408', 'Total Rs. 2,808', 'Cash Rs. 3,000', 'Change Rs. 192', 'Thank you!']) {
    assert.ok(text.includes(part), part);
  }
  assert.equal(text.includes('+92300'), false, 'the phone is not written into the message');
  assert.ok(posWhatsappUrl(RECEIPT).startsWith('https://wa.me/923001234567?text='));
  assert.ok(posWhatsappUrl({ ...RECEIPT, customerPhone: null }).startsWith('https://wa.me/?text='));
  assert.ok(posReceiptText({ ...RECEIPT, voided: true }).includes('VOID'));
});

test('the drawer: expected = starting cash + cash sales - cash paid out; it may go below zero', () => {
  assert.deepEqual(shiftCashSummary(5000, 2000, 6500, 500), { expectedCash: 6500, difference: 0 });
  assert.deepEqual(shiftCashSummary(0, 0, 0, 1000), { expectedCash: -1000, difference: 1000 });
  assert.deepEqual(shiftCashSummary(100, 50, 150), { expectedCash: 150, difference: 0 }, 'cash out defaults to 0 (S10-B2 callers)');
});
