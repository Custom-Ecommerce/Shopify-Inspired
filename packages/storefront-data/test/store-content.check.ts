/*
 * S11-B9d1: the seller's own words and pictures, read the same way by every theme; nothing is said that the seller did not write.
 * From packages/storefront-data run:  npx tsx test/store-content.check.ts  (or: pnpm test)
 */
import assert from "node:assert/strict";
import { aboutOf, heroPicturesOf, introOf, letterIconDataUrl } from "../src/domain/store-content";
import { storeFacts } from "../src/domain/store-facts";
import { loadHomePage } from "../src/server/home";
import { createMockTransport, mockProduct } from "../src/transport/mock";

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

const store = { name: "Zara", description: "We sell lawn.", about: null, themeConfig: null, tagline: null, bannerUrl: null };

check("About: the seller's own title and text, else the description; nothing when switched off or unwritten", () => {
  assert.deepEqual(aboutOf(store), { title: "About Zara", text: "We sell lawn.", imageUrl: null });
  assert.deepEqual(aboutOf({ ...store, about: { title: "Our shop", text: "Since 2001.", imageUrl: "https://x/a.jpg" } }), { title: "Our shop", text: "Since 2001.", imageUrl: "https://x/a.jpg" });
  assert.equal(aboutOf({ ...store, description: "  " }), null);
  assert.equal(aboutOf({ ...store, themeConfig: { showAbout: false } as never }), null);
});

check("the short line: the tagline, else the description, else nothing", () => {
  assert.equal(introOf({ ...store, tagline: "Lawn and more" }), "Lawn and more");
  assert.equal(introOf(store), "We sell lawn.");
  assert.equal(introOf({ tagline: null, description: null }), null);
});

check("hero pictures: the setting, else the banner; a phone picture of its own; a phone-only upload is used everywhere", () => {
  const config = (wide: string | null, phone: string | null) => ({ heroImageUrl: wide, heroImageMobileUrl: phone }) as never;
  assert.deepEqual(heroPicturesOf({ bannerUrl: null, themeConfig: config("w", "p") }), { wide: "w", phone: "p" });
  assert.deepEqual(heroPicturesOf({ bannerUrl: "b", themeConfig: config(null, null) }), { wide: "b", phone: null });
  assert.deepEqual(heroPicturesOf({ bannerUrl: null, themeConfig: config(null, "p") }), { wide: "p", phone: null });
  assert.deepEqual(heroPicturesOf(null), { wide: null, phone: null });
});

check("the tab icon of a store with no icon or logo is a letter of its name, escaped", () => {
  const icon = letterIconDataUrl(" zari");
  assert.ok(icon.startsWith("data:image/svg+xml,"));
  assert.ok(decodeURIComponent(icon).includes(">Z</text>"));
  assert.ok(decodeURIComponent(letterIconDataUrl("<x")).includes(">&lt;</text>"));
});

check("the return window is a fact only when the seller set one", () => {
  const facts = (days: number | null, links: Array<{ label: string; href: string }> = []) => storeFacts({ freeDeliveryOver: null, deliveryEstimate: null, contact: undefined, returnWindowDays: days }, { cod: false, links });
  assert.deepEqual(facts(null), []);
  assert.deepEqual(facts(7), [{ id: "returns", title: "Returns", text: "Accepted within 7 days" }]);
  assert.equal(facts(1)[0]!.text, "Accepted within 1 day");
  assert.deepEqual(facts(7, [{ label: "Returns policy", href: "/pages/returns" }]), [{ id: "returns", title: "Returns policy", text: "Accepted within 7 days", href: "/pages/returns" }]);
});

check("the home page names the products the seller featured, and only then", async () => {
  const product = (id: string, featured: boolean) =>
    mockProduct({ id, slug: id, title: id, currency: "PKR", price: 100, compareAtPrice: null, stockStatus: "in_stock", primaryImage: null, categories: [], avgRating: 0, reviewCount: 0, description: null, highlights: [], images: [], videos: [], seo: { title: null, description: null, imageUrl: null }, tags: [], categorySlugs: [], deliveryCharge: 0, ...(featured ? { featured: true } : {}) } as never);
  const with_ = await loadHomePage(createMockTransport({ products: [product("a", false), product("b", true)] }));
  assert.equal(with_.status, "ok");
  if (with_.status === "ok") assert.deepEqual(with_.data.picks?.map((card) => card.id), ["b"]);
  const without = await loadHomePage(createMockTransport({ products: [product("a", false)] }));
  if (without.status === "ok") assert.equal("picks" in without.data, false);
});

(async () => {
  let failed = 0;
  for (const [name, run] of checks) {
    try {
      await run();
      console.log("ok   " + name);
    } catch (error) {
      failed += 1;
      console.log("FAIL " + name);
      console.log(error instanceof Error ? error.message : String(error));
    }
  }
  console.log(checks.length - failed + " of " + checks.length + " checks passed");
  process.exit(failed === 0 ? 0 : 1);
})();
