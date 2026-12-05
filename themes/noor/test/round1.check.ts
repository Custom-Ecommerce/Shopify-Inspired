/*
 * S11-B8 phase 3 (polish round 1): the decisions of this round that a later change could undo without anyone noticing. The measured values are in
 * docs/themes/noor/PIXEL_AUDIT.md, the findings in POLISH_PLAN.md. Run from packages/storefront-data: npx tsx ../../themes/noor/test/round1.check.ts
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const root = join(src, "..", "..", "..");
const read = (name: string): string => readFileSync(join(src, name), "utf8");
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

check("controls are 44px, words on pictures stand on the scrim token in both modes", () => {
  assert.match(read("styles/noor.css"), /--spacing-control: 2\.75rem;/);
  assert.equal(read("styles/tokens.css").match(/--scrim-text:/g)?.length, 2);
  for (const utility of ["n-scrim-top", "n-scrim-bottom", "n-scrim-hero"]) assert.ok(read("styles/noor.css").includes("@utility " + utility), utility);
  assert.ok(read("components/hero.tsx").includes("n-scrim-hero"));
});

check("pressing, disabled and keyboard focus are always visible", () => {
  const css = read("styles/noor.css");
  assert.match(css, /button:disabled \{\s*cursor: not-allowed;/);
  assert.match(css, /:active \{\s*opacity: 0\.65;/);
  for (const path of files(src)) assert.equal(/focus-visible:outline-1\b/.test(readFileSync(path, "utf8")), false, relative(src, path) + ": a 1px focus ring");
});

check("the way to every search result stays outside the scrolling list", () => {
  const panel = read("components/search-panel.tsx");
  assert.ok(panel.indexOf("shrink-0 border-t") > panel.indexOf("overflow-y-auto"));
  // The last mention is the button itself; the component's own comment names it too.
  assert.ok(panel.lastIndexOf("View all results") > panel.indexOf("shrink-0 border-t"));
});

check("home repeats no picture or name between the mosaic and the new arrivals", () => {
  const home = read("pages/browse.tsx");
  assert.match(home, /const mosaic = distinctPictures\(/);
  assert.match(home, /const fresh = distinctPictures\(catalogue, shown\)/);
});

check("the journal covers exist and are listed with their source", () => {
  const list = readFileSync(join(root, "docs", "themes", "noor", "ASSETS.md"), "utf8");
  for (const name of ["gold", "attar", "henna"]) {
    assert.ok(existsSync(join(root, "apps", "theme-lab", "public", "theme-assets", "noor", "covers", name + ".webp")), name);
    assert.ok(list.includes("covers/" + name + ".webp"), name);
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
