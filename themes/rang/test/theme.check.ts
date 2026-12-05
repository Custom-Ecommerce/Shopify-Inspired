/*
 * S11-B7: Rang: the demo's wire shape, the token file with its accents and each accent's own blocks, no money formatting or storage in a component, and the
 * small rules that are Rang's own (block colours in order, announcement lines). Shared browsing rules are checked in themes/milli/test and
 * packages/storefront-data/test/shared-rules.check.ts. Run from packages/storefront-data: npx tsx ../../themes/rang/test/theme.check.ts
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mockFixturesProblems, type StoreVM } from "@markaz/storefront-data";
import { THEME_APPEARANCE, themeModeStyleSheet } from "../../../packages/contracts/src/theme-config";
import { parseThemeTokenCss, themeTokenProblems } from "../../../packages/contracts/src/theme-tokens";
import { announcementMessages } from "../src/components/announcement";
import { blockTone } from "../src/components/tile";
import { demo } from "../src/demo";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const root = join(src, "..", "..", "..");
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

check("the demo has the live wire shape and its pictures exist at both widths", () => {
  assert.deepEqual(mockFixturesProblems(demo.fixtures), []);
  for (const product of demo.fixtures.products) {
    const images = (product as { images: Array<{ url: string }> }).images;
    for (const image of images) for (const url of [image.url, image.url.replace("-800.webp", "-400.webp")]) assert.ok(existsSync(join(root, "apps", "theme-lab", "public", url)), url);
  }
});

check("one token file, light and dark, 7 accents with a green one, each with its own four blocks, all AA", () => {
  const appearance = THEME_APPEARANCE.rang!;
  const offered = appearance.accents.filter((accent) => accent !== "default");
  assert.equal(offered.length, 7);
  assert.ok(offered.includes("emerald"), "a green accent");
  const accents = Object.fromEntries(offered.map((accent) => [accent, appearance.accentTokens![accent as "emerald"]!]));
  const sets = parseThemeTokenCss(readFileSync(join(src, "styles", "tokens.css"), "utf8"));
  assert.deepEqual(themeTokenProblems(sets, accents), []);
  for (const mode of ["light", "dark"] as const) for (let n = 1; n <= 4; n += 1) assert.ok(sets[mode]["block-" + n] && sets[mode]["block-" + n + "-foreground"], mode + " block " + n);
  const seen = new Set<string>();
  for (const accent of offered) {
    const css = themeModeStyleSheet("rang", { accentPreset: accent });
    assert.match(css, /--block-4-foreground:/, accent);
    seen.add(css);
  }
  assert.equal(seen.size, offered.length, "every accent looks different");
});

check("the registered accents are the ones in docs/themes/rang/accents.json", () => {
  assert.deepEqual(THEME_APPEARANCE.rang!.accentTokens, JSON.parse(readFileSync(join(root, "docs", "themes", "rang", "accents.json"), "utf8")));
});

check("block colours come in a fixed order", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(blockTone), [1, 2, 3, 4, 1, 2]);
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
