/*
 * S11-B9d2: "Store Not Found" only for the backend's own 404, a 503 "try again" page when the backend cannot be reached, and no order while delivery is not
 * known. From packages/storefront-data run:  npx tsx test/store-lookup.check.ts   (or: pnpm test)
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkoutDeliveryOf, quoteCityOf } from "../src/domain/checkout";
import { safeReturnPath, storeLookupRedirect, storeTemporaryPageHtml, withShortRetry } from "../src/domain/store-lookup";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const text = (...parts: string[]): string => readFileSync(join(root, ...parts), "utf8");

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

check("each outcome has its page: only a real 404 is Store Not Found; a failed lookup is the temporary page", () => {
  assert.equal(storeLookupRedirect({ outcome: "ok" }, "/"), null);
  assert.equal(storeLookupRedirect({ outcome: "not-found" }, "/x"), "/store-not-found");
  assert.equal(storeLookupRedirect({ outcome: "unavailable", status: "pending" }, "/x"), "/store-unavailable?state=opening");
  assert.equal(storeLookupRedirect({ outcome: "unavailable", status: "suspended" }, "/x"), "/store-unavailable");
  assert.equal(storeLookupRedirect({ outcome: "error" }, "/products/a?b=1"), "/store-temporarily-unavailable?to=%2Fproducts%2Fa%3Fb%3D1");
});

check("the way back is a path of the same site, never another address", () => {
  assert.equal(safeReturnPath("/cart"), "/cart");
  for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)", "", null, "/a b", "/x\n", "/" + "a".repeat(600), "/store-temporarily-unavailable?to=/"]) {
    assert.equal(safeReturnPath(bad), "/", JSON.stringify(bad));
  }
});

check("the temporary page says to try again, never that the store does not exist, and escapes its link", () => {
  const html = storeTemporaryPageHtml('/search?q="><script>x</script>');
  assert.match(html, /Temporarily unavailable/);
  assert.match(html, />Try again</);
  assert.equal(/not found|does not exist/i.test(html), false);
  assert.equal(html.includes("<script>"), false);
  assert.equal(/https?:\/\//.test(html), false, "no outside file");
});

check("a temporary failure is tried once more; anything else is not", async () => {
  let calls = 0;
  const waits: number[] = [];
  const wait = async (ms: number) => void waits.push(ms);
  const flaky = async () => {
    calls += 1;
    if (calls === 1) throw new Error("502");
    return "ok";
  };
  assert.equal(await withShortRetry(flaky, () => true, wait), "ok");
  assert.deepEqual([calls, waits], [2, [400]]);
  calls = 0;
  await assert.rejects(withShortRetry(async () => { calls += 1; throw new Error("404"); }, () => false, wait), /404/);
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(withShortRetry(async () => { calls += 1; throw new Error("503"); }, () => true, wait), /503/);
  assert.equal(calls, 2, "one retry only");
});

check("the storefront wires it: the layout's rule, a 503 that nothing keeps, the middleware letting it through, sitemap and robots", () => {
  const layout = text("apps", "storefront", "app", "(store)", "tenant", "[tenantKey]", "layout.tsx");
  assert.match(layout, /storeLookupRedirect\(result, /);
  assert.equal(/outcome === 'error'\) redirect\('\/store-not-found'\)/.test(layout), false);
  const route = text("apps", "storefront", "app", "(system)", "store-temporarily-unavailable", "route.ts");
  assert.match(route, /status: 503/);
  assert.match(route, /"cache-control": "no-store"/);
  assert.match(route, /"retry-after"/);
  assert.match(text("apps", "storefront", "middleware.ts"), /'\/store-temporarily-unavailable'/);
  assert.match(text("apps", "storefront", "lib", "tenancy", "resolve-store.ts"), /withShortRetry\(/);
  for (const feed of ["sitemap.xml", "robots.txt"]) {
    assert.match(text("apps", "storefront", "app", "(store)", "tenant", "[tenantKey]", feed, "route.ts"), /outcome === "error"\) return new Response\("Temporarily unavailable", \{ status: 503/, feed);
  }
});

check("delivery is ready only for an answered quote of the city now typed", () => {
  const ready = { status: "ready" as const, hasQuote: true, quotedCity: "Lahore", typedCity: "Lahore " };
  assert.equal(checkoutDeliveryOf(ready), "ready");
  assert.equal(checkoutDeliveryOf({ ...ready, typedCity: "Karachi" }), "working", "the new city is not priced yet");
  assert.equal(checkoutDeliveryOf({ ...ready, status: "loading" }), "working");
  assert.equal(checkoutDeliveryOf({ ...ready, hasQuote: false }), "working");
  assert.equal(checkoutDeliveryOf({ ...ready, status: "idle", hasQuote: false }), "working");
  assert.equal(checkoutDeliveryOf({ ...ready, status: "unavailable", hasQuote: false }), "failed");
  assert.deepEqual([quoteCityOf(" L "), quoteCityOf(" La ")], ["", "La"]);
});

check("all four checkouts switch the button off, hide the total and offer a retry; the hook refuses to place", () => {
  assert.match(text("packages", "storefront-data", "src", "client", "use-checkout-flow.ts"), /if \(delivery !== "ready"\) return;/);
  for (const theme of ["milli", "rang", "noor"]) {
    const page = text("themes", theme, "src", "pages", "cart-checkout.tsx");
    assert.match(page, /disabled=\{flow\.blockReason !== null \|\| flow\.delivery !== "ready"\}/, theme);
    assert.match(page, /flow\.delivery === "ready" \? flow\.money\.grandTotal\.formatted : CHECKOUT_TOTAL_UNKNOWN/, theme);
    assert.match(page, /onClick=\{flow\.retryDelivery\}/, theme);
  }
  const stiletto = text("themes", "stiletto", "src", "components", "checkout", "checkout-section.tsx");
  assert.match(stiletto, /blockReason !== null \|\| delivery !== "ready"\}/);
  assert.match(stiletto, /CHECKOUT_TOTAL_UNKNOWN/);
  assert.match(stiletto, /onClick=\{retryDelivery\}/);
});

check("S11-VERIFY: every store page that can only say 'temporarily unavailable' asks search engines not to index it", () => {
  assert.match(text("apps", "storefront", "components", "no-index.tsx"), /<meta name="robots" content="noindex, nofollow" \/>/);
  const tenant = ["apps", "storefront", "app", "(store)", "tenant", "[tenantKey]"];
  const pages = ["page.tsx", "collections/[handle]/page.tsx", "products/[slug]/page.tsx", "pages/[slug]/page.tsx", "blog/page.tsx", "blog/[slug]/page.tsx", "search/page.tsx"];
  for (const page of pages) {
    const source = text(...tenant, ...page.split("/"));
    const renders = source.split("<Unavailable").length - 1;
    assert.ok(renders > 0, page + " renders the unavailable page");
    // Each <Unavailable is directly after a <NoIndex />.
    assert.equal(source.split(/<NoIndex \/>\s*<Unavailable/).length - 1, renders, page + ": every unavailable render carries <NoIndex />");
    assert.match(source, /import \{ NoIndex \} from "@\/components\/no-index";/);
  }
  assert.match(text("apps", "storefront", "components", "themed-state.tsx"), /<NoIndex \/>\s*<Unavailable \{\.\.\.props\} \/>/, "the error boundary's unavailable page too");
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
