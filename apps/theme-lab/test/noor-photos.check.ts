/*
 * S11-B8: Noor's demo boutique in the lab. Only the Noor preview gets it; the catalogue keeps its shape and edge cases (ids, slugs, prices, options); every
 * picture is a local file that exists at both widths; no other theme's preview points at a Noor file. Run: npx tsx test/noor-photos.check.ts (or pnpm test).
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mockFixturesProblems } from "@markaz/storefront-data";
import { createThemeDataAdapter, labCatalogue } from "../lib/adapter";
import { withNoorPhotos } from "../lib/noor-photos";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const base = labCatalogue();
const noor = withNoorPhotos(base);

check("same products, slugs, prices and options; the one without a picture stays without", () => {
  assert.deepEqual(noor.fixtures.products.map((p) => [p.id, p.slug, p.price, p.options.length]), base.fixtures.products.map((p) => [p.id, p.slug, p.price, p.options.length]));
  // The preview's covers are local files (a live cover must be https), so they are set aside for the wire-shape check and checked as files below.
  assert.deepEqual(mockFixturesProblems({ ...noor.fixtures, articles: noor.fixtures.articles?.map((article) => ({ ...article, coverImageUrl: null })) }), []);
  for (const article of noor.fixtures.articles ?? []) assert.ok(existsSync(join(PUBLIC, article.coverImageUrl!)), String(article.coverImageUrl));
  assert.deepEqual(noor.fixtures.products.filter((p) => p.images.length === 0).length, base.fixtures.products.filter((p) => p.images.length === 0).length);
});

check("every picture is a local Noor file at both widths, and every variant picture is one of its product's", () => {
  for (const product of noor.fixtures.products) {
    for (const image of product.images) {
      assert.match(image.url, /^\/theme-assets\/noor\/photos\/[a-z0-9-]+-800\.webp$/, product.title);
      for (const url of [image.url, image.url.replace("-800.webp", "-400.webp")]) assert.ok(existsSync(join(PUBLIC, url)), url);
    }
    const ids = new Set(product.images.map((image) => image.id));
    for (const variant of product.variants) if (variant.imageId !== null) assert.ok(ids.has(variant.imageId), product.title);
  }
});

check("the sample orders keep their ids and show the renamed products", () => {
  assert.deepEqual(noor.orders.map((order) => order.orderId), base.orders.map((order) => order.orderId));
  const titles = new Map(noor.fixtures.products.map((product) => [product.id, product.title]));
  for (const order of noor.orders) for (const item of order.items) assert.equal(item.title, titles.get(item.productId));
});

check("only the Noor preview gets these photos", () => {
  assert.ok(createThemeDataAdapter("normal", "mock", "noor").catalogue.fixtures.products[0]!.images[0]!.url.startsWith("/theme-assets/noor/"));
  assert.ok(createThemeDataAdapter("normal", "mock", "rang").catalogue.fixtures.products[0]!.images[0]!.url.startsWith("/theme-assets/rang/"));
  assert.ok(createThemeDataAdapter("normal", "mock", "stiletto").catalogue.fixtures.products[0]!.images[0]!.url.startsWith("data:image/svg+xml"));
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
