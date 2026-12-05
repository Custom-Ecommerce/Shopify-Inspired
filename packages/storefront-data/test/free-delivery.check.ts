/*
 * S11-B6b: the free-delivery progress and the demo transport's opt-in delivery charge. Run from packages/storefront-data: npx tsx test/free-delivery.check.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { freeDeliveryProgress } from "../src/domain/free-delivery";
import { storeFacts } from "../src/domain/store-facts";
import { createMockTransport, mockProduct } from "../src/transport/mock";

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

check("no threshold, no bar; below and at the threshold", () => {
  assert.equal(freeDeliveryProgress(null, 100), null);
  assert.equal(freeDeliveryProgress(0, 100), null);
  const part = freeDeliveryProgress(5000, 1250)!;
  assert.deepEqual([part.reached, part.percent, part.remaining.amount], [false, 25, 3750]);
  const done = freeDeliveryProgress(5000, 5000)!;
  assert.deepEqual([done.reached, done.percent, done.remaining.amount], [true, 100, 0]);
});

// S11-B9a (D-130): the live storefront claims free delivery only from the seller's own limit.
check("a store with no free-delivery limit is never given one: no fact, no bar, and the live layout invents no number", () => {
  assert.equal(storeFacts({ freeDeliveryOver: null, deliveryEstimate: null, contact: undefined }, { cod: true }).some((fact) => fact.id === "free"), false);
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "apps", "storefront");
  const layout = readFileSync(join(root, "app", "(store)", "tenant", "[tenantKey]", "layout.tsx"), "utf8");
  assert.equal(/DEFAULT_FREE_DELIVERY|5000/.test(layout), false, "no built-in limit");
  assert.match(layout, /freeDeliveryThreshold: store\.commerce\.freeDeliveryThreshold \|\| null,/);
  assert.match(readFileSync(join(root, "containers", "shell.tsx"), "utf8"), /freeDeliveryOver: snapshot\.commerce\.freeDeliveryThreshold,/);
});

const product = mockProduct({ id: "p1", slug: "p1", title: "Shirt", price: 1000, deliveryCharge: 250 } as never);

check("the demo charges delivery only when its fixtures ask, free from the threshold", async () => {
  const lines = [{ productId: "p1", qty: 1 }];
  assert.equal((await createMockTransport({ products: [product] }).quoteCart({ lines })).deliveryCharges, 0);
  const charging = createMockTransport({ products: [product], delivery: { freeOver: 5000 } });
  const quote = await charging.quoteCart({ lines });
  assert.deepEqual([quote.deliveryCharges, quote.total], [250, 1250]);
  assert.equal((await charging.quoteCart({ lines: [{ productId: "p1", qty: 5 }] })).deliveryCharges, 0);
});

(async () => {
  for (const [name, run] of checks) {
    await run();
    console.log("ok - " + name);
  }
  console.log(checks.length + " checks passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
