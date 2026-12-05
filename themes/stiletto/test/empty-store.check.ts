/*
 * S11-VERIFY (V-09): a Stiletto store with no products shows a plain "coming soon" notice on home and catalog, and no empty carousel, showcase strip,
 * Featured row (with its "View All" button) or "0 Items Available" category row. The lab's "empty" state showed all four before this fix.
 * Source checks, as the other Stiletto checks do: `pnpm --filter @markaz/theme-stiletto test`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = (file: string): string => readFileSync(join(here, "..", "src", file), "utf8");

const home = source("sections/HomePage.tsx");
assert.match(home, /products\.length === 0 \? <EmptyShelves \/> : null/, "home says so when there are no products");
assert.match(home, /show\.categories && categories\.length > 0 && <CategoryCarousel/, "no category carousel without categories");
assert.match(home, /productShowcase\.banner \|\| products\.length > 0 \? <ProductShowcase/, "no showcase strip with neither banner nor products");
assert.match(home, /show\.featured && featuredTabs\.length > 0 &&/, "no Featured row (or View All) with nothing in it");
assert.match(home, /\]\.filter\(\(tab\) => tab\.products\.length > 0\)/, "a Featured tab with no products is left out");

const showcase = source("components/showcase/ProductShowcase.tsx");
assert.match(showcase, /products\.length > 0 \? <ProductCarousel/, "the showcase draws no empty carousel");

const catalog = source("pages/catalog-page.tsx");
assert.match(catalog, /products\.length === 0 \? <EmptyShelves \/> : null/, "catalog says so when there are no products");
assert.match(catalog, /products\.length > 0 && categories\.map/, "no '0 Items Available' rows when there are no products");

const notice = source("components/misc/EmptyShelves.tsx");
assert.match(notice, /Products are coming soon/);
assert.doesNotMatch(notice, /#[0-9a-f]{3,8}\b|rgb\(/i, "colours come from the theme's tokens");

console.log("stiletto empty-store checks passed");
