/*
 * Theme Lab (S11-B4, EP-35.US03.T03): the seeded fake data. Same seed, same data; the live MockFixtures shape; every edge case a theme must survive;
 * no remote picture. Run: npx tsx test/fake-data.check.ts (or pnpm test).
 */
import assert from "node:assert/strict";
import { mockFixturesProblems } from "@markaz/storefront-data";
import { generateLabCatalogue } from "../lib/fake-data";
import { LAB_SEED } from "../lab.config";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const catalogue = generateLabCatalogue(LAB_SEED);
const { products } = catalogue.fixtures;

check("the same seed gives the same data, a different seed different data", () => {
  assert.deepEqual(generateLabCatalogue(LAB_SEED), generateLabCatalogue(LAB_SEED));
  assert.notDeepEqual(generateLabCatalogue(LAB_SEED + 1).fixtures.products.map((p) => p.price), products.map((p) => p.price));
});

check("the fixtures have the live wire shape (the S11-B3 fixture contract)", () => {
  assert.deepEqual(mockFixturesProblems(catalogue.fixtures), []);
});

check("about 40 products, with variants, collections, reviews, posts and pages", () => {
  assert.equal(products.length, 40);
  assert.ok(products.filter((p) => p.hasVariants).length >= 10);
  assert.ok(new Set(products.flatMap((p) => p.categorySlugs)).size >= 5);
  assert.ok(Object.keys(catalogue.fixtures.reviews ?? {}).length >= 5);
  assert.ok((catalogue.fixtures.articles ?? []).length >= 3);
  assert.ok((catalogue.fixtures.pages ?? []).some((page) => page.slug === "about"));
  for (const variantList of products.map((p) => p.variants)) assert.ok(variantList.length >= 1);
});

check("the edge cases are there: long name, Urdu, sale, sold out, low stock, no picture, one and ten pictures, many variants, small and large rupees", () => {
  assert.ok(products.some((p) => p.title.length > 100), "a very long name");
  assert.ok(products.some((p) => /[؀-ۿ]/.test(p.title)), "an Urdu name");
  assert.ok(products.some((p) => p.compareAtPrice !== null && p.compareAtPrice > p.price), "a sale price");
  assert.ok(products.some((p) => p.stockStatus === "out_of_stock"), "sold out");
  assert.ok(products.some((p) => p.stockStatus === "low_stock"), "low stock");
  assert.ok(products.some((p) => p.primaryImage === null && p.images.length === 0), "no picture");
  assert.ok(products.some((p) => p.images.length === 1), "one picture");
  assert.ok(products.some((p) => p.images.length === 10), "ten pictures");
  assert.ok(products.some((p) => p.variants.length >= 30), "many variants");
  assert.ok(products.some((p) => p.price < 100) && products.some((p) => p.price >= 100000), "Rs 99 and a six figure price");
  assert.ok(products.every((p) => Number.isInteger(p.price)), "whole rupees");
});

check("no picture is remote: every image is a generated SVG data URI", () => {
  const urls = [
    ...products.flatMap((p) => [p.primaryImage?.url, ...p.images.map((image) => image.url)]),
    catalogue.store.bannerUrl,
    catalogue.store.logoUrl,
    ...(catalogue.fixtures.articles ?? []).map((article) => article.coverImageUrl),
  ].filter((url): url is string => typeof url === "string");
  assert.ok(urls.length > 40);
  for (const url of urls) assert.match(url, /^data:image\/svg\+xml;/, url.slice(0, 40));
});

check("every variant's picture and every review points at something that exists", () => {
  for (const product of products) {
    const ids = new Set(product.images.map((image) => image.id));
    for (const variant of product.variants) if (variant.imageId !== null) assert.ok(ids.has(variant.imageId), product.slug + " " + variant.id);
    assert.ok(product.variants.some((variant) => variant.id === product.defaultVariantId));
  }
  const slugs = new Set(products.map((p) => p.slug));
  for (const slug of Object.keys(catalogue.fixtures.reviews ?? {})) assert.ok(slugs.has(slug), slug);
});

check("a sample cart and orders for the cart, checkout and order pages", () => {
  const ids = new Set(products.map((p) => p.id));
  assert.ok(catalogue.cartLines.length >= 2);
  for (const line of catalogue.cartLines) assert.ok(ids.has(line.productId));
  const statuses = new Set(catalogue.orders.map((order) => order.status));
  assert.ok(statuses.has("pending") && statuses.has("delivered") && statuses.has("cancelled"));
  for (const order of catalogue.orders) {
    assert.match(order.orderId, /^ORD-/);
    assert.equal(order.total, order.subtotal + order.deliveryCharges - order.discount);
  }
  assert.ok(catalogue.orders.some((order) => order.paymentMethod === "card") && catalogue.orders.some((order) => order.paymentMethod === "cod"));
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
