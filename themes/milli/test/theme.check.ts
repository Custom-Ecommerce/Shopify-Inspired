/*
 * Milli: the pure rules (filters, sort, recommendations, search, picture swatches), the demo's wire shape, the token file with its accents, and that no
 * page builds money text itself. Run from packages/storefront-data: npx tsx ../../themes/milli/test/theme.check.ts (or pnpm --filter @markaz/theme-milli test).
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mockFixturesProblems, toMoney, type ProductCardVM } from "@markaz/storefront-data";
// By path: the theme does not depend on the contracts package.
import { THEME_APPEARANCE } from "../../../packages/contracts/src/theme-config";
import { parseThemeTokenCss, themeTokenProblems } from "../../../packages/contracts/src/theme-tokens";
import { demo } from "../src/demo";
import { NO_FILTERS, applyFilters, galleryFor, matchProducts, recommendFor, sortProducts, swatchPictures } from "@markaz/storefront-data";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const card = (id: string, amount: number, category: string, availability: ProductCardVM["availability"] = "in_stock", discountPercent = 0): ProductCardVM =>
  ({ id, slug: id, title: "Item " + id, price: toMoney(amount), availability, discountPercent, rating: null, categories: [{ id: category, slug: category, name: category }] }) as ProductCardVM;
const list = [card("a", 500, "x"), card("b", 100, "y", "out_of_stock"), card("c", 900, "x", "low_stock", 30)];
const ids = (products: ProductCardVM[]): string[] => products.map((product) => product.id);

check("filters by availability, category and price; low stock counts as in stock", () => {
  assert.deepEqual(ids(applyFilters(list, NO_FILTERS)), ["a", "b", "c"]);
  assert.deepEqual(ids(applyFilters(list, { ...NO_FILTERS, availability: ["in"] })), ["a", "c"]);
  assert.deepEqual(ids(applyFilters(list, { ...NO_FILTERS, categories: ["y"] })), ["b"]);
  assert.deepEqual(ids(applyFilters(list, { ...NO_FILTERS, min: 200, max: 800 })), ["a"]);
});

check("sorts without changing the list it was given", () => {
  assert.deepEqual(ids(sortProducts(list, "price-asc")), ["b", "a", "c"]);
  assert.deepEqual(ids(sortProducts(list, "discount")), ["c", "a", "b"]);
  assert.deepEqual(ids(sortProducts(list, "featured")), ["a", "b", "c"]);
  assert.deepEqual(ids(list), ["a", "b", "c"]);
});

check("recommends the same category first, never the product itself, sold out last; search matches titles and categories", () => {
  assert.deepEqual(ids(recommendFor(list, list[0]!)), ["c", "b"]);
  assert.deepEqual(ids(matchProducts(list, "item b")), ["b"]);
  assert.deepEqual(ids(matchProducts(list, "  ")), []);
});

check("picture swatches only when every colour has its own picture; the chosen picture comes first", () => {
  const gallery = [{ id: "1", url: "u1", alt: "" }, { id: "2", url: "u2", alt: "" }];
  const variant = (value: string, imageId: string | null) => ({ optionValues: [value], imageId });
  const product = { options: [{ name: "Colour", values: ["Red", "Blue"] }], variants: [variant("Red", "1"), variant("Blue", "2")], gallery };
  assert.deepEqual([...swatchPictures(product as never, 0)!], [["Red", "u1"], ["Blue", "u2"]]);
  assert.equal(swatchPictures({ ...product, variants: [variant("Red", "1"), variant("Blue", null)] } as never, 0), null);
  assert.equal(swatchPictures({ ...product, variants: [variant("Red", "1"), variant("Blue", "1")] } as never, 0), null);
  assert.equal(swatchPictures({ ...product, options: [{ name: "Size", values: ["Red", "Blue"] }] } as never, 0), null);
  assert.deepEqual(galleryFor(gallery, "2").map((image) => image.id), ["2", "1"]);
});

check("the demo has the live wire shape", () => {
  assert.deepEqual(mockFixturesProblems(demo.fixtures), []);
});

check("one token file, light and dark, 7 accents with a green one, all AA", () => {
  const appearance = THEME_APPEARANCE.milli!;
  const offered = appearance.accents.filter((accent) => accent !== "default");
  assert.equal(offered.length, 7);
  assert.ok(offered.includes("emerald"), "a green accent");
  const accents = Object.fromEntries(offered.map((accent) => [accent, appearance.accentTokens![accent as "emerald"]!]));
  assert.deepEqual(themeTokenProblems(parseThemeTokenCss(readFileSync(join(src, "styles", "tokens.css"), "utf8")), accents), []);
});

check("no page or component formats money or builds a rupee string, calls fetch or touches storage", () => {
  const stack = [join(src, "components"), join(src, "pages"), join(src, "lib"), join(src, "ui")];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        stack.push(path);
        continue;
      }
      const source = readFileSync(path, "utf8");
      assert.equal(/Intl\.NumberFormat|toLocaleString\(|["'`]Rs\.?\s|\bfetch\(|localStorage|sessionStorage/.test(source), false, name);
    }
  }
});

let failed = 0;
for (const [name, run] of checks) {
  try {
    run();
    console.log("ok   " + name);
  } catch (error) {
    failed += 1;
    console.log("FAIL " + name);
    console.log(error);
  }
}
process.exit(failed === 0 ? 0 : 1);
