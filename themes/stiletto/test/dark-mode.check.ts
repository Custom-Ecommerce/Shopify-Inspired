/*
 * D-129: Stiletto's light and dark. The default light look must stay what it was, the dark set must answer every light name, accents must match the docs, and
 * the shopper's switch must use the shared hook. No test runner is needed: `pnpm --filter @markaz/theme-stiletto test`.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { THEME_APPEARANCE } from "../../../packages/contracts/src/theme-config";
import { parseThemeTokenCss, themeTokenProblems } from "../../../packages/contracts/src/theme-tokens";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const source = (file: string): string => readFileSync(join(here, "..", "src", file), "utf8");

const sets = parseThemeTokenCss(source("styles/tokens.css"));
const appearance = THEME_APPEARANCE.stiletto!;

// ---- one token file, both sets, the same names (fonts, radius and the like included)
assert.equal(existsSync(join(here, "..", "src", "tokens")), false, "the old token folder is gone");
assert.deepEqual(Object.keys(sets.dark).sort(), Object.keys(sets.light).sort(), "every light token has a dark value");

// ---- the old light colours, as oklch()
const LIGHT: Record<string, string> = {
  "brand-primary": "oklch(0.178 0 0)", // #111111
  "surface-primary": "oklch(0.982 0.004 91.4)", // #FAF9F6
  "surface-inverse": "oklch(0 0 0)",
  "text-muted": "oklch(0.51 0 0)", // #666666
  cta: "oklch(0.178 0 0)",
  "cta-strong": "oklch(0 0 0)",
  "nav-transparent-text": "oklch(0.925 0.045 112.7)", // #E6EAC8
  "separator-bg": "transparent",
};
for (const [name, value] of Object.entries(LIGHT)) assert.equal(sets.light[name], value, name);

// ---- AA for the standard pairs and every accent, light and dark
const accents = Object.fromEntries(appearance.accents.filter((a) => a !== "default").map((a) => [a, appearance.accentTokens![a as "rose"]!]));
assert.deepEqual(themeTokenProblems(sets, accents), []);
assert.deepEqual(JSON.parse(readFileSync(join(root, "docs", "themes", "stiletto", "accents.json"), "utf8")), appearance.accentTokens, "accents.json is the source");

// ---- dark mode keeps a seller's light-mode colours out, and the browser's own controls dark
const css = source("styles/stiletto.css");
assert.ok(css.includes('@import "./tokens.css";'));
assert.ok(css.includes('html[data-theme="stiletto"].dark [data-themed]'));
assert.ok(css.includes("color-scheme: dark !important"));
assert.ok(css.includes("data-stiletto-never-dark"), "the primitives' own dark: styles stay off");

// ---- the shopper's switch: the shared hook, a name, a focus outline, no theme-local storage
const toggle = source("components/header/ModeToggle.tsx");
assert.ok(toggle.includes("useColorMode(storefrontThemeConfigOf(store).colorMode)"));
assert.ok(toggle.includes("aria-label={label}") && toggle.includes("focus-visible:outline-2") && toggle.includes("size-11"));
assert.equal(/localStorage|document\.cookie|next-themes/.test(toggle), false);
assert.ok(source("components/header/Header.tsx").includes('<ModeToggle className={isHomePage ? "hidden min-[1180px]:flex" : "hidden md:flex"} />'), "no overlap with the home menu");
assert.ok(source("components/header/MobileMenuSheet.tsx").includes('<ModeToggle variant="row" />'));

// ---- the platform's next-themes cannot turn a light store dark
const apply = readFileSync(join(root, "apps", "storefront", "components", "theme-scope-apply.tsx"), "utf8");
assert.ok(apply.includes("new MutationObserver(keep)") && apply.includes('html.getAttribute("data-mode") === "dark"'));

console.log("stiletto dark-mode checks passed");
