/*
 * S11-B7 phase 3: the home page's picture ledger: a seller's category banner is kept, otherwise a picture not shown above is chosen, and the "About" pair
 * never repeats one. Run from packages/storefront-data: npx tsx ../../themes/rang/test/pictures.check.ts
 */
import assert from "node:assert/strict";
import type { CategoryVM, ProductCardVM } from "@markaz/storefront-data";
import { pictureLedger } from "../src/lib/pictures";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const picture = (url: string) => ({ url, alt: url });
const card = (id: string, url: string | null, second?: string): ProductCardVM =>
  ({ id, slug: id, title: id, image: url ? picture(url) : null, ...(second ? { hoverImage: picture(second) } : {}), categories: [{ id: "c", slug: "c", name: "C" }] }) as unknown as ProductCardVM;
const category = (url: string | null): CategoryVM => ({ id: "c", slug: "c", name: "Cloth", image: url ? picture(url) : null, productCount: 3, href: "/collections/c" });

const products = [card("a", "u-a"), card("b", "u-b", "u-b2"), card("c", "u-c")];

check("a category borrowing a shown product's picture gets one nobody has shown", () => {
  const ledger = pictureLedger(products, [products[0]!, products[1]!]);
  assert.equal(ledger.category(category("u-a")).image!.url, "u-b2");
  // The next section may not take it again: it moves on to the next product.
  assert.equal(ledger.category(category("u-a")).image!.url, "u-c");
});

check("a seller's banner is never replaced", () => {
  const given = category("banner");
  assert.equal(pictureLedger(products, products).category(given), given);
});

check("nothing unused: the category keeps its own picture", () => {
  const ledger = pictureLedger([card("a", "u-a")], [card("a", "u-a")]);
  assert.equal(ledger.category(category("u-a")).image!.url, "u-a");
});

check("the pair takes two unshown pictures or none", () => {
  assert.deepEqual(pictureLedger(products, [products[0]!]).pair().map((p) => p.image!.url), ["u-c", "u-b"]);
  assert.deepEqual(pictureLedger(products, products.slice(0, 2)).pair().map((p) => p.image!.url), ["u-c", "u-b2"]);
  assert.deepEqual(pictureLedger([card("a", "u-a")], [card("a", "u-a")]).pair(), []);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
