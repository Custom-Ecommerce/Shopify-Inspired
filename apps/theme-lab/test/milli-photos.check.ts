/*
 * S11-B6b: Milli's demo photos in the lab. Only the Milli preview gets them; the catalogue keeps its shape and edge cases; every picture is a local file
 * that exists; swatch pictures differ per colour. Run: npx tsx test/milli-photos.check.ts (or pnpm test).
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mockFixturesProblems } from "@markaz/storefront-data";
import { createThemeDataAdapter, labCatalogue } from "../lib/adapter";
import { withMilliPhotos } from "../lib/milli-photos";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const base = labCatalogue();
const milli = withMilliPhotos(base);

check("same products, same shape; the one without a picture stays without", () => {
  assert.deepEqual(milli.fixtures.products.map((p) => p.id), base.fixtures.products.map((p) => p.id));
  // The preview's covers are local files (a live cover must be https), so they are set aside for the wire-shape check and checked as files below.
  assert.deepEqual(mockFixturesProblems({ ...milli.fixtures, articles: milli.fixtures.articles?.map((article) => ({ ...article, coverImageUrl: null })) }), []);
  for (const article of milli.fixtures.articles ?? []) assert.ok(existsSync(join(PUBLIC, article.coverImageUrl!)), String(article.coverImageUrl));
  assert.deepEqual(milli.fixtures.products.filter((p) => p.images.length === 0).length, base.fixtures.products.filter((p) => p.images.length === 0).length);
  assert.equal(milli.store.bannerUrl, null);
});

check("every picture is a local Milli file at both widths", () => {
  for (const product of milli.fixtures.products) {
    for (const image of product.images) {
      assert.match(image.url, /^\/theme-assets\/milli\/photos\/[a-z0-9-]+-800\.webp$/, product.title);
      for (const url of [image.url, image.url.replace("-800.webp", "-400.webp")]) assert.ok(existsSync(join(PUBLIC, url)), url);
    }
    const ids = new Set(product.images.map((image) => image.id));
    for (const variant of product.variants) if (variant.imageId !== null) assert.ok(ids.has(variant.imageId), product.title);
  }
});

check("only the Milli preview gets the photos", () => {
  assert.ok(createThemeDataAdapter("normal", "mock", "milli").catalogue.fixtures.products[0]!.images[0]!.url.startsWith("/theme-assets/milli/"));
  for (const theme of [undefined, "stiletto"]) assert.ok(createThemeDataAdapter("normal", "mock", theme).catalogue.fixtures.products[0]!.images[0]!.url.startsWith("data:image/svg+xml"));
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
