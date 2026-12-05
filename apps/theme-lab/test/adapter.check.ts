/*
 * Theme Lab (S11-B4, EP-35.US03.T02 and T04): the data adapter is a thin switch over the EXISTING storefront-data transports; the data states; the
 * settings cookie. Run: npx tsx test/adapter.check.ts (or pnpm test).
 */
import assert from "node:assert/strict";
import { loadCatalogPage, loadHomePage, loadProductPage, TransportUnavailableError } from "@markaz/storefront-data/server";
import { createThemeDataAdapter, fixturesForState, labCatalogue, SLOW_MS, transportForState } from "../lib/adapter";
import { DEFAULT_LAB_SETTINGS, parseLabSettings, serializeLabSettings } from "../lib/settings";
import { labPages } from "../lib/lab-pages";
import { LAB_DATA_SOURCE } from "../lab.config";

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

check("the lab reads the mock side by default, and the mock side is the storefront-data mock transport over the seeded fixtures", async () => {
  assert.equal(LAB_DATA_SOURCE, "mock");
  const adapter = createThemeDataAdapter("normal");
  assert.equal(adapter.source, "mock");
  assert.equal(adapter.transport.kind, "mock");
  assert.equal(adapter.clientFixtures, labCatalogue().fixtures, "the browser's cart runs on the same fixtures");
  const home = await loadHomePage(adapter.transport);
  assert.equal(home.status, "ok");
  const slug = labCatalogue().fixtures.products[0]!.slug;
  const product = await loadProductPage(adapter.transport, slug);
  assert.equal(product.status, "ok");
});

check("the remote side is the real remote transport, built without any network call, and needs no client fixtures", () => {
  let called = false;
  const original = globalThis.fetch;
  globalThis.fetch = (async () => {
    called = true;
    throw new Error("no network in a check");
  }) as typeof fetch;
  try {
    const adapter = createThemeDataAdapter("normal", "remote");
    assert.equal(adapter.source, "remote");
    assert.equal(adapter.transport.kind, "remote");
    assert.equal(adapter.clientFixtures, null);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
});

check("the empty state has no products or posts; the sold out state has every product and variant out of stock", async () => {
  const fixtures = labCatalogue().fixtures;
  assert.equal(fixturesForState(fixtures, "empty").products.length, 0);
  const empty = await loadCatalogPage(createThemeDataAdapter("empty").transport);
  assert.deepEqual(empty, { status: "ok", products: [] });
  const soldOut = fixturesForState(fixtures, "sold-out");
  assert.equal(soldOut.products.length, fixtures.products.length);
  assert.ok(soldOut.products.every((p) => p.stockStatus === "out_of_stock" && p.variants.every((v) => v.availability === "out_of_stock")));
  assert.ok(fixtures.products.some((p) => p.stockStatus === "in_stock"), "the seeded data itself is not changed");
});

check("the error state makes every read unreachable, so pages show the theme's Unavailable state", async () => {
  const adapter = createThemeDataAdapter("error");
  await assert.rejects(() => adapter.transport.getProducts(), (error: unknown) => error instanceof TransportUnavailableError);
  assert.equal((await loadHomePage(adapter.transport)).status, "unavailable");
  assert.equal((await loadCatalogPage(adapter.transport)).status, "unavailable");
});

check("the slow state waits before every read and then answers normally", async () => {
  const waits: number[] = [];
  const base = createThemeDataAdapter("normal").transport;
  const slow = transportForState(base, "slow", async (ms) => {
    waits.push(ms);
  });
  const products = await slow.getProducts();
  assert.ok(products.length > 0);
  assert.deepEqual(waits, [SLOW_MS]);
  assert.equal(transportForState(base, "normal"), base, "normal changes nothing");
});

check("the settings cookie: a round trip keeps every value; junk and markup read as the defaults", () => {
  const settings = { ...DEFAULT_LAB_SETTINGS, mode: "dark" as const, accent: "emerald" as const, state: "slow" as const, font: "serif" as const, heroTitle: "Eid sale", announcement: "Free delivery" };
  assert.deepEqual(parseLabSettings(serializeLabSettings(settings)), settings);
  assert.deepEqual(parseLabSettings("theme=nope&mode=neon&accent=purple&state=broken&font=Arial"), { ...DEFAULT_LAB_SETTINGS });
  assert.deepEqual(parseLabSettings(undefined), { ...DEFAULT_LAB_SETTINGS });
  assert.equal(parseLabSettings("heroTitle=" + encodeURIComponent("<script>x</script>")).heroTitle, "scriptx/script");
  assert.equal(parseLabSettings("heroTitle=" + "x".repeat(200)).heroTitle.length, 80);
});

check("the page list covers every store page and the catalogue's edge cases, with unique ids usable as file names", () => {
  const pages = labPages(labCatalogue());
  const ids = pages.map((page) => page.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ["home", "catalog", "product", "product-long-name", "product-urdu", "product-sold-out", "product-no-image", "cart", "checkout", "order", "track", "blog", "not-found"]) {
    assert.ok(ids.includes(id), id);
  }
  for (const page of pages) {
    assert.match(page.id, /^[a-z0-9-]+$/);
    assert.ok(page.path.startsWith("/"), page.path);
  }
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
