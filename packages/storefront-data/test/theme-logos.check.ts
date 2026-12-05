/*
 * S11-A2: each theme's own wordmark, and what is gone from Stiletto: the data-source tags overlay and the Standard Undergarments logo. A source guard (no
 * browser): it reads the theme files. From packages/storefront-data run:
 *
 *   npx tsx test/theme-logos.check.ts        (or: pnpm test)
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const text = (path: string): string => readFileSync(join(root, path), "utf8");

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (/\.(ts|tsx|css)$/.test(name)) out.push(path);
  }
  return out;
}

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

check("no theme draws data-source tags or uses the old logo pictures or name", () => {
  assert.equal(existsSync(join(root, "themes", "stiletto", "src", "badges")), false);
  for (const file of files(join(root, "themes"))) {
    if (!/[\\/]src[\\/]/.test(file)) continue;
    const source = readFileSync(file, "utf8");
    assert.equal(/SourceBadges|data-source-badges|THEME_DATA_BADGES|theme-assets\/stiletto\/logo|Standard Undergarments/i.test(source), false, relative(root, file));
  }
});

const MARKS = [
  { file: "themes/stiletto/src/components/brand/StilettoWordmark.tsx", name: "Stiletto" },
  { file: "themes/milli/src/components/wordmark.tsx", name: "Milli" },
  { file: "themes/rang/src/components/wordmark.tsx", name: "Rang" },
  { file: "themes/noor/src/components/wordmark.tsx", name: "Noor" },
];

check("each theme has its own wordmark: drawn shapes with a name, no font and no picture file", () => {
  for (const mark of MARKS) {
    const source = text(mark.file);
    assert.match(source, /role="img"/, mark.file);
    assert.ok(source.includes('aria-label="' + mark.name + '"'), mark.file);
    assert.match(source, /currentColor/, mark.file);
    assert.equal(/<text[\s>]|<image[\s>]|<img[\s>]|fontFamily/.test(source), false, mark.file);
  }
});

check("the wordmark stands in only on the theme demo, and never over a store's own logo", () => {
  for (const slug of ["milli", "rang", "noor"]) {
    assert.match(text("themes/" + slug + "/src/layout.tsx"), /showWordmark: mode === "demo" && !store\.logoUrl/, slug);
  }
  assert.match(text("themes/stiletto/src/components/brand/BrandDisplay.tsx"), /const showWordmark = !brand\.logo && store\?\.mode === "demo";/);
  assert.match(text("themes/stiletto/src/layout/layout.tsx"), /!store\.logoUrl && data\.mode === "demo"/);
});

check("Stiletto's own default copy does not speak of undergarments (demo product names are content, not copy)", () => {
  // The demo catalogue and the sample are left as they are.
  for (const file of files(join(root, "themes", "stiletto", "src"))) {
    const path = relative(root, file).split("\\").join("/");
    if (!/\/src\/(content|pages|components)\//.test(path)) continue;
    assert.equal(/undergarment|nightwear|lingerie|intimate|bra & panty/i.test(readFileSync(file, "utf8")), false, path);
  }
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
