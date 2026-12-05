/*
 * Sprint 11 (Milli): the recently viewed list and the optional second picture. Run from packages/storefront-data: npx tsx test/recently-viewed.check.ts
 */
import assert from "node:assert/strict";
import { RECENT_MAX, createRecentStore, recentKey, withViewed } from "../src/domain/recently-viewed";
import { createMockTransport, mockProduct } from "../src/transport/mock";
import { toProductCardVM } from "../src/view-models/product-card";

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

check("newest first, no repeats, at most RECENT_MAX", () => {
  assert.deepEqual(withViewed(["a", "b"], "b"), ["b", "a"]);
  let ids: readonly string[] = [];
  for (let i = 0; i < RECENT_MAX + 5; i += 1) ids = withViewed(ids, "p" + i);
  assert.equal(ids.length, RECENT_MAX);
  assert.equal(ids[0], "p" + (RECENT_MAX + 4));
});

check("a store keeps its list in storage, reads a corrupt entry as empty and works without storage", () => {
  const data = new Map<string, string>();
  const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  const store = createRecentStore(recentKey("s1"), () => storage);
  store.record("a");
  store.record("b");
  assert.deepEqual(createRecentStore(recentKey("s1"), () => storage).getIds(), ["b", "a"]);
  assert.deepEqual(createRecentStore(recentKey("s2"), () => storage).getIds(), []);
  store.prune(["b"]);
  assert.deepEqual(store.getIds(), ["a"]);
  data.set(recentKey("s3"), "not json");
  assert.deepEqual(createRecentStore(recentKey("s3"), () => storage).getIds(), []);
  const memory = createRecentStore("x", () => null);
  memory.record("z");
  assert.deepEqual(memory.getIds(), ["z"]);
});

const base = {
  id: "p1", slug: "lawn-suit", title: "Lawn suit", currency: "PKR", price: 2500, compareAtPrice: null, stockStatus: "in_stock",
  primaryImage: { url: "https://res.cloudinary.com/demo/1.jpg", alt: "one" }, categories: [], avgRating: 0, reviewCount: 0, description: null, highlights: [],
  images: [{ url: "https://res.cloudinary.com/demo/1.jpg", alt: "one" }], videos: [], seo: { title: null, description: null, imageUrl: null }, tags: [], categorySlugs: [], deliveryCharge: 0,
};

check("a card carries hoverImage only when there is a second picture", async () => {
  const two = mockProduct({ ...base, images: [...base.images, { url: "https://res.cloudinary.com/demo/2.jpg", alt: "two" }] } as never);
  const [summary] = await createMockTransport({ products: [two] }).getProducts();
  assert.equal(toProductCardVM(summary!).hoverImage?.url, "https://res.cloudinary.com/demo/2.jpg");
  const [single] = await createMockTransport({ products: [mockProduct(base as never)] }).getProducts();
  assert.equal("hoverImage" in toProductCardVM(single!), false);
});

// S11-B10: in an async function, because tsx runs this file as CommonJS, where a top-level await is refused before any check runs.
(async () => {
  let failed = 0;
  for (const [name, run] of checks) {
    try {
      await run();
      console.log("ok   " + name);
    } catch (error) {
      failed += 1;
      console.log("FAIL " + name);
      console.log(error);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
})();
