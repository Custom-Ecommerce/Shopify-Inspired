/*
 * S11-B8: Noor: the demo's wire shape, the token file with its accents, no money formatting, storage or colour literal in a component, square corners, and
 * the small rules that are Noor's own (announcement lines, nothing moving by itself). Shared browsing rules are checked in
 * packages/storefront-data/test/shared-rules.check.ts. Run from packages/storefront-data: npx tsx ../../themes/noor/test/theme.check.ts
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { mockFixturesProblems, type StoreVM } from "@markaz/storefront-data";
import { THEME_APPEARANCE, themeModeStyleSheet } from "../../../packages/contracts/src/theme-config";
import { parseThemeTokenCss, themeTokenProblems } from "../../../packages/contracts/src/theme-tokens";
import { announcementMessages } from "../src/components/announcement";
import { demo } from "../src/demo";
import { smallOf, srcSetOf } from "../src/lib/assets";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const root = join(src, "..", "..", "..");
// S11-B9d2: the demo files live in the Theme Lab.
const publicDir = join(root, "apps", "theme-lab", "public");
const HERO_VIDEO = "/theme-assets/noor/video/hero.mp4";
const HERO_POSTER = "/theme-assets/noor/video/hero-poster.webp";
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx|css)$/.test(name) ? [path] : [];
  });
}
const components = ["components", "pages", "lib", "ui"].flatMap((dir) => files(join(src, dir))).concat(join(src, "layout.tsx"));

check("the demo has the live wire shape and its pictures exist at both widths", () => {
  assert.deepEqual(mockFixturesProblems(demo.fixtures), []);
  for (const product of demo.fixtures.products) {
    const images = (product as { images: Array<{ url: string }> }).images;
    for (const image of images) for (const url of [image.url, image.url.replace("-800.webp", "-400.webp")]) assert.ok(existsSync(join(publicDir, url)), url);
  }
});

check("our own photos offer both widths; a seller's address is left alone; the hero clip and poster exist", () => {
  const own = "/theme-assets/noor/photos/locket-800.webp";
  assert.equal(smallOf(own), "/theme-assets/noor/photos/locket-400.webp");
  assert.match(srcSetOf(own) ?? "", /-400\.webp 400w, .*-800\.webp 800w$/);
  assert.equal(srcSetOf("https://cdn.example/p.jpg"), undefined);
  for (const url of [HERO_VIDEO, HERO_POSTER]) assert.ok(existsSync(join(publicDir, url)), url);
  assert.ok(statSync(join(publicDir, HERO_VIDEO)).size < 1_500_000, "the hero clip stays small");
});

check("every demo file is listed with its licence in docs/themes/noor/ASSETS.md", () => {
  const list = readFileSync(join(root, "docs", "themes", "noor", "ASSETS.md"), "utf8");
  for (const name of readdirSync(join(publicDir, "theme-assets", "noor", "photos"))) assert.ok(list.includes("`" + name.replace(/-(400|800)\.webp$/, "") + "`"), name);
  assert.equal(/Restricted/.test(list.split("## Video")[1]?.split("##")[0] ?? ""), false, "no restricted-licence clip");
});

check("one token file, light and dark, 7 accents with a green one, all AA, square corners", () => {
  const appearance = THEME_APPEARANCE.noor!;
  assert.deepEqual([...appearance.modes], ["light", "dark"]);
  const offered = appearance.accents.filter((accent) => accent !== "default");
  assert.equal(offered.length, 7);
  assert.ok(offered.includes("emerald"), "a green accent");
  const accents = Object.fromEntries(offered.map((accent) => [accent, appearance.accentTokens![accent as "emerald"]!]));
  const sets = parseThemeTokenCss(readFileSync(join(src, "styles", "tokens.css"), "utf8"));
  assert.deepEqual(themeTokenProblems(sets, accents), []);
  assert.equal(sets.light.radius, "0rem");
  const seen = new Set<string>();
  for (const accent of offered) seen.add(themeModeStyleSheet("noor", { accentPreset: accent }));
  assert.equal(seen.size, offered.length, "every accent looks different");
});

check("the registered accents are the ones in docs/themes/noor/accents.json", () => {
  assert.deepEqual(THEME_APPEARANCE.noor!.accentTokens, JSON.parse(readFileSync(join(root, "docs", "themes", "noor", "accents.json"), "utf8")));
});

check("the announcement says the seller's words first, then only what the settings say; off means nothing", () => {
  const store = { announcement: "Eid sale", deliveryEstimate: "2 days", freeDeliveryOver: 5000, contact: null, themeConfig: null } as unknown as StoreVM;
  const messages = announcementMessages(store, true);
  assert.equal(messages[0], "Eid sale");
  assert.deepEqual(messages.slice(1, 3), ["Cash on delivery", "Delivery time: 2 days"]);
  assert.match(messages[3]!, /^Free delivery on orders over /);
  assert.deepEqual(announcementMessages({ announcement: null, contact: null } as unknown as StoreVM, false), []);
  assert.deepEqual(announcementMessages({ ...store, themeConfig: { announcementEnabled: false } } as unknown as StoreVM, true), []);
});

check("no page or component formats money or builds a rupee string, calls fetch, touches storage or writes a colour", () => {
  for (const path of components) {
    const source = readFileSync(path, "utf8");
    const name = relative(src, path);
    assert.equal(/Intl\.NumberFormat|toLocaleString\(|["'`]Rs\.?\s|\bfetch\(|localStorage|sessionStorage/.test(source), false, name);
    assert.equal(/oklch\(|rgb\(|hsl\(|#[0-9a-fA-F]{6}\b/.test(source), false, name + ": a colour literal");
  }
});

check("nothing moves by itself: no timers that change content, no scrolling words", () => {
  for (const name of ["components/announcement.tsx", "components/home/quotes.tsx", "components/hero.tsx"]) {
    assert.equal(/setInterval/.test(readFileSync(join(src, name), "utf8")), false, name);
  }
  assert.match(readFileSync(join(src, "styles", "noor.css"), "utf8"), /prefers-reduced-motion: reduce/);
});

check("home keeps the data map's order and hides what has no data", () => {
  const home = readFileSync(join(src, "pages", "browse.tsx"), "utf8");
  const order = ["<Hero />", "<Statement", "<Mosaic", "<CollectionPanels", 'title="New in"', "<Spotlight", "<ShopTheSet", 'title="On sale"', "<Journal", "<Quotes", "<VisitCard", 'layout="service"'];
  const at = order.map((mark) => home.indexOf(mark));
  assert.ok(at.every((index) => index >= 0), "every section is there");
  assert.deepEqual(at, [...at].sort((a, b) => a - b), "in order");
  assert.match(home, /config\?\.showCategories !== false/);
  assert.match(home, /config\?\.showReviews !== false/);
  assert.match(home, /config\?\.showBlog !== false/);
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
