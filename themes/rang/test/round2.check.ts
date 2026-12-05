/*
 * S11-B7-P4 (Rang round 2): the pixel audit's rules, as a source guard. One control height, one icon weight, block colours as classes, and the home page
 * saying and showing each thing once. No browser: `pnpm --filter @markaz/theme-rang test`.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (file: string): string => readFileSync(join(src, file), "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.tsx$/.test(name) ? [path] : [];
  });
}

const css = read("styles/rang.css");
assert.match(css, /--spacing-control: 3rem;/);
assert.match(css, /--spacing-tap: 2\.75rem;/);
assert.match(css, /--icon-stroke: 1\.5;/);
assert.match(css, /\.lucide:not\(\.r-heavy\) \{\s*stroke-width: var\(--icon-stroke\);/);
assert.match(css, /@media \(width >= 80rem\) \{\s*:root \{\s*--header-h: 6rem;/);

for (const file of files(src)) {
  const source = readFileSync(file, "utf8");
  const name = relative(src, file);
  assert.equal(/\b(min-h|h)-13\b/.test(source), false, name + ": a 52px control (use control)");
  assert.equal(/style=\{\{[^}]*(background|color)\s*:/.test(source), false, name + ": an inline colour (use the block's classes)");
  for (const stroke of source.matchAll(/<[A-Za-z.]+[^<>]*strokeWidth=\{[0-9.]+\}[^<>]*>/g)) assert.ok(stroke[0].includes("r-heavy") || name.includes("wordmark"), name + ": a one-off stroke weight");
}

const home = read("pages/browse.tsx");
assert.ok(home.includes("hideOnWide={inHero}"), "the hero chips are not repeated by the row under them on wide screens");
assert.ok(home.includes("catalogue.filter((product) => !taken.has(product.id))"), "the sale row repeats nothing above it");
assert.ok(home.includes('!(freeBlock && cue.id === "free")'), "free delivery is said once");
assert.ok(home.includes("{stocked ? <OfferBlocks"), "no offers in an empty shop");
assert.ok(home.indexOf("<MoreCategories") < home.indexOf("<ReviewsStrip"), "shopping before proof");

assert.ok(read("components/footer.tsx").includes("footer.links.filter((item) => item.href !== storePaths.track())"), "Track order once in the footer");
assert.ok(read("layout.tsx").includes("!nav.links.some((link) => link.href === page.href)"), "the utility row leaves out the header's links");

console.log("rang round-2 checks passed");
