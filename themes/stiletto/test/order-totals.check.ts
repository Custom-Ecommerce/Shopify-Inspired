/*
 * Checks for Sprint 8 (S8-B1, D-118): the money rows of Stiletto's order confirmation, and that the cart drawer and the checkout show the tax line the server quoted. The
 * logic lives in pure files (the adapter and storefront-data's tax line); the components only render what they are given, and these checks read their source for it.
 * No test runner is needed. From themes/stiletto run (the workspace runner uses packages/storefront-data for tsx):
 *
 *   npx tsx test/order-totals.check.ts
 *
 * Exits non-zero on the first failing check.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orderTotalRows } from "@markaz/storefront-data";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const source = (file: string): string => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const stiletto = (amount: number): string => `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;

// S11-B3 (FIX NOW A): the row logic and its full checks moved to packages/storefront-data (test/order-confirmation.check.ts). Stiletto keeps its "Rs. 1,299" look.
check("Stiletto's rows still read exactly as before through its own formatter", () => {
  const rows = orderTotalRows({ subtotal: 3000, discount: 300, deliveryCharges: 250, total: 3460, taxAmount: 510, taxMode: "exclusive", taxLabel: "GST" }, stiletto);
  assert.deepEqual(rows.map((row) => [row.key, row.value]), [["subtotal", "Rs. 3,000"], ["discount", "-Rs. 300"], ["delivery", "Rs. 250"], ["tax", "Rs. 510"], ["total", "Rs. 3,460"]]);
});

check("the order confirmation page renders its money rows from the shared rows", () => {
  const page = source("src/pages/order-confirmation-page.tsx");
  assert.match(page, /orderTotalRows\(order, money\)/);
  assert.match(page, /from "@markaz\/storefront-data\/client"/);
  assert.doesNotMatch(page, /label="Delivery"/, "the rows are not hand-written in the page any more");
});

check("the checkout summary and the cart drawer show the tax line only when the server quoted one", () => {
  const adapter = source("src/adapters/checkout.ts");
  assert.match(adapter, /tax: flow\.tax/, "the adapter passes on the shared hook's tax, which is the server's quote");
  assert.doesNotMatch(adapter, /taxAmount \*|ratePercent/, "no tax arithmetic in the theme");
  const checkout = source("src/components/checkout/checkout-section.tsx");
  assert.match(checkout, /\{tax && \(/);
  assert.match(checkout, /tax\.label/);
  assert.match(checkout, /tax\.amount\.formatted/);
  assert.ok(checkout.indexOf("checkout-tax") < checkout.indexOf("Total Amount"), "the tax line is above the total");
  const drawer = source("src/components/header/CartDrawer.tsx");
  assert.match(drawer, /\{check\.tax && \(/);
  assert.match(drawer, /check\.tax\.label/);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
