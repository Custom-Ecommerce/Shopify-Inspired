/*
 * S11-B6c: the home page's rows. Run from packages/storefront-data: npx tsx ../../themes/milli/test/home.check.ts
 */
import assert from "node:assert/strict";
import { customerFavourites, newArrivals, quoteOf, reviewedProducts, unseenProducts, type ProductCardVM, type StorefrontReview } from "@markaz/storefront-data";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const card = (id: string, average = 0, count = 0): ProductCardVM => ({ id, slug: id, title: id, rating: count > 0 ? { average, count } : null }) as ProductCardVM;
const ids = (products: ProductCardVM[]): string[] => products.map((product) => product.id);
const list = [...Array.from({ length: 8 }, (_, i) => card("n" + i)), card("a", 4, 1), card("b", 5, 1), card("c", 5, 3), card("d", 3, 9), card("e")];

check("arrivals are the head of the list; reviewed products come best rated, then most reviewed", () => {
  assert.deepEqual(ids(newArrivals(list)), ["n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7"]);
  assert.deepEqual(ids(reviewedProducts(list, 3)), ["c", "b", "a"]);
});

check("favourites never repeat an arrival and need a full row", () => {
  assert.deepEqual(ids(customerFavourites(list)), ["c", "b", "a", "d"]);
  assert.deepEqual(customerFavourites(list.filter((product) => product.id !== "d")), []);
});

check("the About pictures come from products the rows have not shown, each picture once, only products with several pictures", () => {
  const picture = (id: string, url: string, several = true): ProductCardVM => ({ ...card(id), image: { url, alt: "" }, ...(several ? { hoverImage: { url: url + "2", alt: "" } } : {}) });
  const many = [...Array.from({ length: 8 }, (_, i) => picture("n" + i, "u" + i)), picture("x", "a"), picture("y", "a"), picture("z", "b", false), picture("w", "c")];
  assert.deepEqual(ids(unseenProducts(many)), ["w", "y"]);
});

const review = (id: string, rating: number, body: string, createdAt: string): StorefrontReview => ({ id, rating, body, createdAt, title: null, displayName: "x", verified: true, reply: null });

check("a quote has four or five stars and words: the highest, then the newest", () => {
  assert.equal(quoteOf([review("1", 3, "ok", "2026-01-01"), review("2", 5, "  ", "2026-01-02")]), null);
  assert.equal(quoteOf([review("1", 4, "good", "2026-03-01"), review("2", 5, "great", "2026-01-01"), review("3", 5, "great too", "2026-02-01")])?.id, "3");
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
