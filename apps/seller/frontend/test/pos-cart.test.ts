import { test } from "node:test";
import assert from "node:assert/strict";
import type { PosCatalogProduct, PosCatalogVariant } from "@markaz/contracts/pos";
import {
  EMPTY_CART,
  addToCart,
  attemptFor,
  cartStorageKey,
  cartTotals,
  discountNeedsPin,
  effectivePayments,
  finishBlockedReason,
  itemCount,
  lineKey,
  parseCounter,
  parseDiscount,
  parseRupees,
  paymentState,
  removeLine,
  saleBody,
  saleErrorText,
  serializeCounter,
  setQty,
  type Cart,
} from "../lib/pos-cart";

// Sprint 10 (S10-B4, EP-34.US04): the counter cart. Quantities and stock, the totals the server will answer (discount, both tax modes), split payments and
// the change, what survives a reload (never a PIN), and the one Idempotency-Key per finish attempt.

const P1 = "65c0000000000000000000a1";
const V1 = "65c0000000000000000000b1";
const P2 = "65c0000000000000000000a2";
const V2 = "65c0000000000000000000b2";

const kurta: PosCatalogProduct = { productId: P1, title: "Lawn kurta", variants: [] };
const small: PosCatalogVariant = { variantId: V1, title: "Small", sku: "KUR-S", barcode: "896", price: 2500, stock: 2 };
const mug: PosCatalogProduct = { productId: P2, title: "Chai mug", variants: [] };
const mugV: PosCatalogVariant = { variantId: V2, title: "Default", sku: "MUG-1", barcode: null, price: 450, stock: null };

const GST_EX = { enabled: true, ratePercent: 17, mode: "exclusive" as const, label: "GST" };
const GST_IN = { enabled: true, ratePercent: 17, mode: "inclusive" as const, label: "GST" };

function cartWith(...adds: [PosCatalogProduct, PosCatalogVariant][]): Cart {
  let cart = EMPTY_CART;
  for (const [p, v] of adds) cart = addToCart(cart, p, v).cart;
  return cart;
}

test("adding: a new line, the same variant again adds one, never above the stock; out of stock is refused with a message", () => {
  let cart = cartWith([kurta, small]);
  assert.equal(cart.lines.length, 1);
  assert.equal(cart.lines[0]!.variantTitle, "Small");
  cart = addToCart(cart, kurta, small).cart;
  assert.equal(cart.lines[0]!.qty, 2);
  const third = addToCart(cart, kurta, small);
  assert.equal(third.added, false);
  assert.match(third.problem ?? "", /Only 2 of Lawn kurta/);
  const out = addToCart(EMPTY_CART, kurta, { ...small, stock: 0 });
  assert.equal(out.added, false);
  assert.match(out.problem ?? "", /out of stock/);
  const untracked = cartWith([mug, mugV], [mug, mugV], [mug, mugV]);
  assert.equal(untracked.lines[0]!.qty, 3, "no stock count: no stock limit");
  assert.equal(untracked.lines[0]!.variantTitle, "", "the Default variant shows no name");
});

test("quantity: kept between 1 and the stock; 0 removes the line; remove takes it out", () => {
  const cart = cartWith([kurta, small], [mug, mugV]);
  const key = lineKey({ productId: P1, variantId: V1 });
  assert.equal(setQty(cart, key, 9).lines[0]!.qty, 2, "capped at the stock");
  assert.equal(setQty(cart, key, 0).lines.length, 1);
  assert.equal(removeLine(cart, key).lines.map((l) => l.title).join(), "Chai mug");
  assert.equal(itemCount(setQty(cart, lineKey({ productId: P2, variantId: V2 }), 4)), 5);
});

test("totals: no tax, exclusive tax added after the discount, inclusive tax shown but not added; whole rupees", () => {
  const cart = { ...cartWith([kurta, small], [mug, mugV]), discount: { type: "percent" as const, value: 10 } };
  assert.deepEqual(cartTotals(cart, null), { subtotal: 2950, discount: 295, taxAmount: 0, taxIncluded: false, total: 2655 });
  const ex = cartTotals(cart, GST_EX);
  assert.equal(ex.taxAmount, Math.round(2655 * 0.17));
  assert.equal(ex.total, 2655 + ex.taxAmount);
  const inc = cartTotals(cart, GST_IN);
  assert.equal(inc.total, 2655);
  assert.equal(inc.taxIncluded, true);
  assert.ok(inc.taxAmount > 0 && inc.taxAmount < 2655 * 0.17);
  assert.equal(cartTotals(cart, { ...GST_EX, enabled: false }).taxAmount, 0);
});

test("discount: typed text, percent at most 100, the manager PIN above the cashier limit", () => {
  assert.deepEqual(parseDiscount("percent", ""), { discount: null, problem: null });
  assert.deepEqual(parseDiscount("percent", "12"), { discount: { type: "percent", value: 12 }, problem: null });
  assert.match(parseDiscount("percent", "120").problem ?? "", /at most 100/);
  assert.match(parseDiscount("amount", "1.5").problem ?? "", /whole number/);
  const cart = cartWith([kurta, small]); // 2500
  assert.equal(discountNeedsPin({ ...cart, discount: { type: "percent", value: 5 } }, 5), false);
  assert.equal(discountNeedsPin({ ...cart, discount: { type: "percent", value: 6 } }, 5), true);
  assert.equal(discountNeedsPin({ ...cart, discount: { type: "amount", value: 125 } }, 5), false, "125 is exactly 5%");
  assert.equal(discountNeedsPin({ ...cart, discount: { type: "amount", value: 126 } }, 5), true);
});

test("payments: nothing typed is the exact total in cash; cash over the total is change; split cash plus card; short and card over are refused", () => {
  const cart = cartWith([kurta, small], [mug, mugV]); // 2950
  assert.deepEqual(effectivePayments(cart, 2950), [{ method: "cash", amount: 2950 }]);
  assert.deepEqual(paymentState(cart, 2950), { ok: true, paid: 2950, change: 0, due: 0 });
  assert.deepEqual(paymentState({ ...cart, payments: [{ method: "cash", amount: 5000 }] }, 2950), { ok: true, paid: 5000, change: 2050, due: 0 });
  assert.deepEqual(paymentState({ ...cart, payments: [{ method: "card", amount: 2000 }, { method: "cash", amount: 1000 }] }, 2950), { ok: true, paid: 3000, change: 50, due: 0 });
  const short = paymentState({ ...cart, payments: [{ method: "cash", amount: 2000 }] }, 2950);
  assert.equal(short.ok, false);
  assert.equal(short.ok ? 0 : short.due, 950);
  const over = paymentState({ ...cart, payments: [{ method: "card", amount: 3000 }] }, 2950);
  assert.equal(over.ok, false);
  assert.match(over.ok ? "" : over.message, /Only cash/);
  assert.equal(parseRupees("Rs. 1,500"), 1500);
  assert.equal(parseRupees("12.5"), null);
});

test("the sale body: lines without prices, the payments, the discount and phone only when set, and never an approval", () => {
  const cart = { ...cartWith([kurta, small]), customerPhone: " 0300 1234567 ", discount: { type: "amount" as const, value: 100 } };
  const body = saleBody(cart, 2400);
  assert.deepEqual(body, {
    lines: [{ productId: P1, variantId: V1, qty: 1 }],
    payments: [{ method: "cash", amount: 2400 }],
    discount: { type: "amount", value: 100 },
    customerPhone: "0300 1234567",
  });
  assert.equal(JSON.stringify(body).includes("unitPrice"), false);
  assert.deepEqual(Object.keys(saleBody(cartWith([mug, mugV]), 450)).sort(), ["lines", "payments"]);
});

test("one Idempotency-Key per attempt: a retry or double click of the same sale reuses it; a changed cart gets a new one", () => {
  let n = 0;
  const makeKey = () => `pos-key-${++n}`;
  const body = saleBody(cartWith([kurta, small]), 2500);
  const first = attemptFor(null, body, makeKey);
  assert.equal(first.key, "pos-key-1");
  assert.equal(attemptFor(first, saleBody(cartWith([kurta, small]), 2500), makeKey).key, "pos-key-1", "same sale: same key");
  assert.equal(attemptFor(first, { ...body, approval: { approverId: P1, pin: "1234" } } as never, makeKey).key, "pos-key-1", "an approval is not part of the sale");
  assert.equal(attemptFor(first, saleBody(cartWith([kurta, small], [mug, mugV]), 2950), makeKey).key, "pos-key-2");
});

test("the cart survives a reload in this browser, one per store and person; a PIN is never written; broken data is an empty cart", () => {
  assert.equal(cartStorageKey("s1", "u1"), "markaz.pos.cart.s1.u1");
  const cart = { ...cartWith([kurta, small]), customerPhone: "0300", discount: { type: "percent" as const, value: 5 }, payments: [{ method: "cash" as const, amount: 3000 }] };
  const pending = { key: "pos-abcdefgh", body: { ...saleBody(cart, 2375), approval: { approverId: P1, pin: "482915" } } as never };
  const text = serializeCounter(cart, pending);
  assert.equal(text.includes("482915"), false, "the PIN is never kept");
  const back = parseCounter(text);
  assert.deepEqual(back.cart, cart);
  assert.equal(back.pending?.key, "pos-abcdefgh");
  assert.equal("approval" in (back.pending?.body ?? {}), false);
  assert.deepEqual(parseCounter("{not json").cart, EMPTY_CART);
  assert.deepEqual(parseCounter(JSON.stringify({ v: 2, cart })).cart, EMPTY_CART);
  assert.deepEqual(parseCounter(null), { cart: EMPTY_CART, pending: null });
  const tampered = JSON.stringify({ v: 1, cart: { lines: [{ ...cart.lines[0], qty: -3 }, { ...cart.lines[0], unitPrice: "free" }], payments: [{ method: "bitcoin", amount: 5 }] }, pending: null });
  assert.deepEqual(parseCounter(tampered).cart.lines, []);
  assert.deepEqual(parseCounter(tampered).cart.payments, []);
});

test("offline: Finish is disabled with a clear message first, whatever else is ready (no offline POS)", () => {
  const cart = cartWith([kurta, small]);
  const ready = { online: true, busy: false, shiftOpen: true, cart, payment: paymentState(cart, 2500) };
  assert.equal(finishBlockedReason(ready), null);
  assert.match(finishBlockedReason({ ...ready, online: false }) ?? "", /No internet connection.*cart is kept/);
  assert.match(finishBlockedReason({ ...ready, busy: true }) ?? "", /Saving/);
  assert.match(finishBlockedReason({ ...ready, shiftOpen: false }) ?? "", /Open a shift/);
  assert.match(finishBlockedReason({ ...ready, cart: EMPTY_CART, payment: paymentState(EMPTY_CART, 0) }) ?? "", /Scan or search/);
  assert.match(finishBlockedReason({ ...ready, payment: paymentState({ ...cart, payments: [{ method: "cash", amount: 10 }] }, 2500) }) ?? "", /do not cover/);
});

test("answers: a lost answer says the same sale is checked again, never made twice; stock, shift and PIN answers are plain", () => {
  assert.match(saleErrorText(0, null, null), /never made twice/);
  assert.equal(saleErrorText(409, "OUT_OF_STOCK", '"Mug" does not have 3 in stock.'), '"Mug" does not have 3 in stock.');
  assert.match(saleErrorText(409, "SHIFT_NOT_OPEN", null), /Open a shift/);
  assert.equal(saleErrorText(403, "PIN_INVALID", null), "That PIN is not right.");
  assert.match(saleErrorText(403, "POS_APPROVAL_REQUIRED", null), /manager PIN/);
});
