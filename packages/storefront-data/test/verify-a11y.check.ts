/*
 * S11-VERIFY (V-16), what the production accessibility pass found and fixed:
 * - Milli and Rang product pages went from the h1 straight to an h3 (the details accordion); the accordion now takes a heading level and the product
 *   page asks for h2 (the themes style h2 and h3 alike, so nothing looks different).
 * - Noor's quantity steps were 42px tall inside a 44px bordered group; they now cover the border and are 44px.
 * - Stiletto's stock badge text ("In stock", "Only 1 left") was 3.6:1 on its badge in light mode; now at least AA (4.5:1) in both modes.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AA_TEXT, contrastRatio, parseOklch, parseThemeTokenCss } from "../../contracts/src/theme-tokens";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const text = (...parts: string[]): string => readFileSync(join(root, ...parts), "utf8");

for (const theme of ["milli", "rang"]) {
  const accordion = text("themes", theme, "src", "ui", "accordion.tsx");
  assert.match(accordion, /headingLevel = 3 \}/, theme + ": Radix's h3 stays the default");
  assert.match(accordion, /const Heading = headingLevel === 2 \? "h2" : "h3";/);
  assert.match(accordion, /<Primitive\.Header asChild>\s*<Heading className="font-sans">/, theme + ": the row heading is the chosen level");
  assert.match(text("themes", theme, "src", "pages", "product.tsx"), /<Accordion idBase="details" headingLevel=\{2\}/, theme + ": the details right under the h1 are h2");
  const css = text("themes", theme, "src", "styles", theme + ".css");
  assert.match(css, /h1,\s*h2,\s*h3 \{/, theme + ": h2 and h3 share one style, so the change is not visible");
}

const stepper = text("themes", "noor", "src", "components", "quantity.tsx");
assert.match(stepper, /const step = "inline-flex -my-px w-11 self-stretch /, "Noor's steps stretch over the 1px border: 44px tall");
assert.doesNotMatch(stepper, /const step = "[^"]*\bh-full\b/, "h-full would hold them at the inside height (42px)");
assert.match(stepper, /size === "lg" \? "h-control" : "h-tap"/);
assert.match(text("themes", "noor", "src", "styles", "noor.css"), /--spacing-control: 2\.75rem;[\s\S]*--spacing-tap: 2\.75rem;/, "control and tap are 44px");

const sets = parseThemeTokenCss(text("themes", "stiletto", "src", "styles", "tokens.css"));
for (const mode of ["light", "dark"] as const) {
  const fg = parseOklch(sets[mode]["status-positive-text"] ?? "");
  const bg = parseOklch(sets[mode]["status-positive-bg"] ?? "");
  assert.ok(fg && bg, mode + ": both badge colours are oklch");
  const ratio = contrastRatio(fg!, bg!);
  assert.ok(ratio >= AA_TEXT, "Stiletto " + mode + " stock badge " + ratio.toFixed(2) + ":1 is below AA");
}

console.log("verify-a11y checks passed");
