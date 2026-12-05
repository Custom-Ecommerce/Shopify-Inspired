/*
 * Checks for Sprint 11 (S11-B3, EP-35.US02.T04, FIX NOW A): the theme-neutral order logic moved here from the Stiletto theme. The payment wording, the order
 * money rows, the tab's last-order memory, the checkout refusal words and the shape of the checkout view hook. No test runner is needed. From
 * packages/storefront-data run:
 *
 *   npx tsx test/order-confirmation.check.ts
 *
 * Exits non-zero on the first failing check.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { awaitingCardPayment, formatMoneyAmount, orderTotalRows, paymentSummary, whatHappensNext } from "../src/domain/order-confirmation";
import { LAST_ORDER_KEY, readLastOrder, rememberLastOrder } from "../src/client/last-order";
import { checkoutFailureMessage, checkoutServerFieldError } from "../src/client/checkout-failure";
import { toMoney } from "../src/domain/money";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};
const source = (file: string): string => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const stiletto = (amount: number): string => `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;

// ------------------------------------------------------------------------------------------------------------------- payment wording

check("the order page says what is true about payment", () => {
  assert.deepEqual(paymentSummary({ paymentMethod: "card", paymentStatus: "paid", status: "pending" }), { method: "Card", state: "Paid" });
  assert.deepEqual(paymentSummary({ paymentMethod: "card", paymentStatus: "unpaid", status: "pending" }), { method: "Card", state: "Awaiting payment" });
  assert.deepEqual(paymentSummary({ paymentMethod: "card", paymentStatus: "unpaid", status: "cancelled" }), { method: "Card", state: "Payment not completed" });
  assert.deepEqual(paymentSummary({ paymentMethod: "cod", paymentStatus: "unpaid", status: "pending" }), { method: "Cash on Delivery", state: "Pay when it arrives" });
  assert.deepEqual(paymentSummary({ paymentMethod: "cod", paymentStatus: "unpaid", status: "cancelled" }), { method: "Cash on Delivery", state: "Not charged" });
  assert.deepEqual(paymentSummary({ paymentMethod: "cod", paymentStatus: "collected", status: "delivered" }), { method: "Cash on Delivery", state: "Paid" });
});

check("what happens next depends on where the order stands", () => {
  assert.match(whatHappensNext({ paymentMethod: "cod", paymentStatus: "unpaid", status: "pending" }), /WhatsApp/);
  assert.match(whatHappensNext({ paymentMethod: "card", paymentStatus: "unpaid", status: "pending" }), /waiting/);
  assert.match(whatHappensNext({ paymentMethod: "card", paymentStatus: "unpaid", status: "cancelled" }), /cancelled/);
});

check("only an unpaid, not cancelled card order is still awaited (the confirmation poll)", () => {
  assert.equal(awaitingCardPayment({ paymentMethod: "card", paymentStatus: "unpaid", status: "pending" }), true);
  assert.equal(awaitingCardPayment({ paymentMethod: "card", paymentStatus: "paid", status: "pending" }), false);
  assert.equal(awaitingCardPayment({ paymentMethod: "card", paymentStatus: "unpaid", status: "cancelled" }), false);
  assert.equal(awaitingCardPayment({ paymentMethod: "cod", paymentStatus: "unpaid", status: "pending" }), false);
});

// ------------------------------------------------------------------------------------------------------------------- money rows

const base = { subtotal: 3000, discount: 0, deliveryCharges: 250, total: 3250 };

check("an order with no tax reads exactly as it did: subtotal, delivery, total", () => {
  const rows = orderTotalRows({ ...base }, stiletto);
  assert.deepEqual(rows.map((row) => row.key), ["subtotal", "delivery", "total"]);
  assert.equal(rows.at(-1)?.strong, true);
  assert.deepEqual(orderTotalRows({ ...base, taxAmount: 0, taxMode: "exclusive", taxLabel: "Tax" }, stiletto), rows, "a tax of 0 shows no line");
});

check("an exclusive tax shows as the store's label, between delivery and the total", () => {
  const rows = orderTotalRows({ ...base, total: 3760, taxAmount: 510, taxMode: "exclusive", taxLabel: "GST" }, stiletto);
  assert.deepEqual(rows.map((row) => row.key), ["subtotal", "delivery", "tax", "total"]);
  assert.equal(rows.find((row) => row.key === "tax")?.label, "GST");
  assert.equal(rows.find((row) => row.key === "tax")?.value, "Rs. 510");
  assert.equal(rows.at(-1)?.value, "Rs. 3,760");
});

check("an inclusive tax shows as 'Tax (included)'; a missing label is 'Tax'; the discount sits above delivery", () => {
  assert.equal(orderTotalRows({ ...base, taxAmount: 436, taxMode: "inclusive", taxLabel: "VAT" }, stiletto).find((row) => row.key === "tax")?.label, "VAT (included)");
  const rows = orderTotalRows({ ...base, discount: 300, total: 3510, taxAmount: 459, taxMode: "exclusive", taxLabel: null }, stiletto);
  assert.deepEqual(rows.map((row) => row.key), ["subtotal", "discount", "delivery", "tax", "total"]);
  assert.equal(rows.find((row) => row.key === "tax")?.label, "Tax");
  assert.equal(rows.find((row) => row.key === "discount")?.value, "-Rs. 300");
});

check("delivery reads 'Free' at 0 and carries no money", () => {
  const rows = orderTotalRows({ subtotal: 6000, discount: 0, deliveryCharges: 0, total: 6600, taxAmount: 600, taxMode: "exclusive", taxLabel: "Tax" });
  const delivery = rows.find((row) => row.key === "delivery");
  assert.equal(delivery?.value, "Free");
  assert.equal(delivery?.money, null);
});

check("without a formatter every value is the view model's Money.formatted (the rule for new themes)", () => {
  const rows = orderTotalRows({ ...base, total: 3760, taxAmount: 510, taxMode: "exclusive", taxLabel: "GST" });
  for (const row of rows) {
    if (row.money === null) continue;
    assert.equal(row.value, (row.key === "discount" ? "-" : "") + row.money.formatted, row.key);
    assert.equal(row.value.includes("Rs."), false, row.key + ": no hand-built Rs. string");
  }
  assert.equal(formatMoneyAmount(3760), toMoney(3760).formatted);
});

// ------------------------------------------------------------------------------------------------------------------- last order memory

class TabStorage {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}
const tab = new TabStorage();
(globalThis as unknown as { window: unknown }).window = { sessionStorage: tab };

check("the tab keeps only the order number and the token, under the one shared key", () => {
  tab.values.clear();
  rememberLastOrder({ orderId: "ORD-1", accessToken: "tok", ...({ whatsapp: "03001234567", phone: "03001234567", total: 5 } as object) });
  assert.deepEqual([...tab.values.keys()], [LAST_ORDER_KEY]);
  assert.equal(LAST_ORDER_KEY.includes("stiletto"), false, "the key belongs to no theme");
  const stored = tab.values.get(LAST_ORDER_KEY) as string;
  assert.deepEqual(JSON.parse(stored), { orderId: "ORD-1", accessToken: "tok" });
  assert.equal(/0300|923|whatsapp|phone/i.test(stored), false);
});

check("it reads back for its own order only", () => {
  tab.values.clear();
  rememberLastOrder({ orderId: "ORD-1", accessToken: "tok" });
  assert.deepEqual(readLastOrder("ORD-1"), { orderId: "ORD-1", accessToken: "tok" });
  assert.equal(readLastOrder("ORD-2"), null);
});

check("an order a tab kept under the previous Stiletto key is still found; the oldest key with a phone is removed", () => {
  tab.values.clear();
  tab.setItem("stiletto:last-order:v2", JSON.stringify({ orderId: "ORD-9", accessToken: "old" }));
  assert.deepEqual(readLastOrder("ORD-9"), { orderId: "ORD-9", accessToken: "old" });
  tab.setItem("stiletto:last-order", JSON.stringify({ orderId: "ORD-1", total: 5, whatsapp: "03001234567" }));
  assert.equal(readLastOrder("ORD-1"), null);
  assert.equal(tab.getItem("stiletto:last-order"), null);
});

// ------------------------------------------------------------------------------------------------------------------- checkout words and hook

check("the checkout banner words are fixed, and a developer-worded refusal is not shown as it is", () => {
  assert.equal(checkoutFailureMessage({ kind: "empty_cart" }), "Your cart is empty!");
  assert.equal(checkoutFailureMessage({ kind: "out_of_stock", productId: "p", productTitle: "Lawn suit" }), "Lawn suit is out of stock. Please remove it and try again.");
  assert.equal(checkoutFailureMessage({ kind: "unknown_product", productId: null, productTitle: null }), "An item in your cart is no longer available. Please remove it and try again.");
  assert.equal(checkoutFailureMessage({ kind: "invalid_request", message: "lines.0.qty: too big" }), "Please check your details and try again.");
  assert.equal(checkoutFailureMessage({ kind: "invalid_request", message: "Choose a city." }), "Choose a city.");
  assert.equal(checkoutFailureMessage({ kind: "contact_blocked", message: "We cannot take this order." }), "We cannot take this order.");
  assert.match(checkoutFailureMessage({ kind: "unconfirmed" }), /not be charged twice/);
  assert.equal(checkoutFailureMessage({ kind: "unavailable" }), "Could not place order. Please try again.");
  assert.deepEqual(checkoutServerFieldError({ kind: "invalid_request", message: "customer.phone: enter a valid number" }), { field: "phone", message: "Enter a valid number" });
});

check("the checkout view hook takes every amount from the server's quote and remembers the order with the shared memory", () => {
  const hook = source("src/client/use-checkout-flow.ts");
  assert.match(hook, /priced \? priced\.tax : null/, "the tax comes from the quote");
  assert.doesNotMatch(hook, /taxAmount \*|ratePercent/, "no tax arithmetic");
  assert.match(hook, /rememberLastOrder\(/);
  assert.match(hook, /storePaths\.order\(/);
  assert.doesNotMatch(hook, /from "next\//, "the package does not depend on Next: the theme passes navigate");
  // S11-B6: the amounts also come as view-model Money, so a new theme never formats rupees itself.
  assert.match(hook, /money: \{ subtotal: toMoney\(subtotal\)/);
  assert.match(hook, /lineTotalMoneyOf/);
  const index = source("src/client/index.ts");
  for (const name of ["useCheckoutFlow", "useConfirmedOrder", "readLastOrder", "rememberLastOrder", "orderTotalRows", "paymentSummary", "whatHappensNext"]) assert.match(index, new RegExp("\\b" + name + "\\b"), name);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
