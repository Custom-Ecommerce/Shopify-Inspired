/*
 * S11-B7: the rules every theme shares and that are new here: the on-sale filter, the real-discount-only line and the facts a theme may state.
 * (Filters, sort, rows and swatches moved from Milli keep their checks in themes/milli/test.)
 */
import assert from "node:assert/strict";
import { activeFilterCount, applyFilters, biggestDiscount, newArrivals, NO_FILTERS, onSaleProducts, returnsLinkOf, storeFacts, toMoney, whatsappHref, type ProductCardVM } from "../src";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const card = (id: string, discountPercent = 0, availability: ProductCardVM["availability"] = "in_stock"): ProductCardVM =>
  ({ id, slug: id, title: id, price: toMoney(100), compareAt: discountPercent > 0 ? toMoney(200) : null, discountPercent, availability, rating: null, categories: [] }) as ProductCardVM;
const ids = (products: ProductCardVM[]): string[] => products.map((product) => product.id);
const list = [card("a"), card("b", 20), card("c", 50, "out_of_stock"), card("d", 30), card("e", 30)];

check("the on-sale filter keeps struck prices and counts as one filter", () => {
  assert.deepEqual(ids(applyFilters(list, { ...NO_FILTERS, onSale: true })), ["b", "c", "d", "e"]);
  assert.equal(activeFilterCount({ ...NO_FILTERS, onSale: true }), 1);
  assert.equal(activeFilterCount(NO_FILTERS), 0);
});

check("only a discount that can be bought now is advertised; none means null", () => {
  assert.deepEqual(ids(onSaleProducts(list, 2)), ["b", "d"]);
  assert.equal(biggestDiscount(list)?.id, "d");
  assert.equal(biggestDiscount([card("a"), card("c", 50, "out_of_stock")]), null);
  assert.deepEqual(ids(newArrivals(list, 2)), ["a", "b"]);
});

const store = { freeDeliveryOver: 5000, deliveryEstimate: "2 days", contact: { phone: null, whatsapp: "+92 300 1234567", email: null, address: null, city: null } };
const links = [{ label: "About", href: "/pages/about" }, { label: "Returns and exchange", href: "/pages/returns" }];

check("a store with nothing set has no facts", () => {
  assert.deepEqual(storeFacts(null, { cod: false }), []);
});

check("facts come only from what is set, in a fixed order", () => {
  assert.deepEqual(storeFacts(store, { cod: true, links }).map((fact) => fact.id), ["cod", "time", "free", "returns", "whatsapp"]);
  assert.deepEqual(storeFacts({ ...store, freeDeliveryOver: null, deliveryEstimate: null }, { cod: false }).map((fact) => fact.id), ["whatsapp"]);
});

check("a product that ships free does not repeat the store's free-delivery amount", () => {
  assert.deepEqual(storeFacts(store, { cod: false, deliveryLabel: "Free delivery", deliveryFree: true }).map((fact) => fact.id), ["fee", "whatsapp"]);
});

check("links: WhatsApp from a number, returns only from the store's own page", () => {
  assert.equal(whatsappHref("+92 300 1234567"), "https://wa.me/923001234567");
  assert.equal(whatsappHref("https://wa.me/1"), "https://wa.me/1");
  assert.equal(returnsLinkOf(links)?.href, "/pages/returns");
  assert.equal(returnsLinkOf([{ label: "Returns", href: "https://example.com/returns" }]), undefined);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
