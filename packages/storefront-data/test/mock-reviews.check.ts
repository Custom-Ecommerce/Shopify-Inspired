/*
 * S11-B7 phase 3: the mock's sample orders (MockFixtures.orders, given by the Theme Lab only). A delivered one can be reviewed once per product; any other is
 * refused as the live store refuses it. Run: npx tsx test/mock-reviews.check.ts
 */
import assert from "node:assert/strict";
// A real demo catalogue, so the products have the full live shape.
import { demo } from "../../../themes/rang/src/demo";
import { createMockTransport, mockFixturesProblems, type StorefrontOrder } from "../src";

const checks: Array<[string, () => Promise<void>]> = [];
const check = (name: string, run: () => Promise<void>): void => {
  checks.push([name, run]);
};

const products = demo.fixtures.products.slice(0, 1);
const productId = products[0]!.id;
const order = (orderId: string, status: StorefrontOrder["status"]): StorefrontOrder =>
  ({
    orderId,
    status,
    paymentMethod: "cod",
    paymentStatus: "unpaid",
    subtotal: 100,
    deliveryCharges: 0,
    discount: 0,
    total: 100,
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    customerName: "Test",
    phone: "+923001234567",
    city: "Lahore",
    address: "House 1",
    items: [{ productId, variantId: "v1", title: "One", variantTitle: "Default", unitPrice: 100, qty: 1, lineTotal: 100 }],
  }) as unknown as StorefrontOrder;
const fixtures = { products, orders: [order("ORD-D", "delivered"), order("ORD-P", "pending")] };
const who = { orderId: "ORD-D", phone: "03001234567" };

check("fixtures with sample orders keep the live shape check quiet", async () => {
  assert.deepEqual(mockFixturesProblems(fixtures), []);
});

check("a delivered order lists its products and can review each once", async () => {
  const transport = createMockTransport(fixtures);
  const first = await transport.getReviewEligibility!(who);
  assert.equal(first?.eligible, true);
  assert.deepEqual(first?.items, [{ productId, productTitle: "One" }]);
  const sent = await transport.submitReview!({ ...who, productId, rating: 5, body: "Good" });
  assert.equal(sent?.status, "approved");
  assert.deepEqual((await transport.getReviewEligibility!(who))?.items, []);
});

check("an order that is not delivered is refused; a wrong phone finds nothing", async () => {
  const transport = createMockTransport(fixtures);
  assert.equal((await transport.getReviewEligibility!({ ...who, orderId: "ORD-P" }))?.reason, "not_delivered");
  await assert.rejects(() => transport.submitReview!({ ...who, orderId: "ORD-P", productId, rating: 5, body: "Good" }) as Promise<unknown>);
  assert.equal(await transport.getReviewEligibility!({ ...who, phone: "03009999999" }), null);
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
