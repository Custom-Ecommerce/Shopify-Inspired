import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Sprint 15a: the colour tokens (and the contrast guard over them, 4 themes x light/dark) moved to packages/design-tokens
// (`pnpm --filter @markaz/design-tokens check:contrast`). This app no longer owns a :root of its own, so what is left to
// assert here is that it takes the shared tokens and does not bring back a private palette.
const css = fs.readFileSync(path.join(process.cwd(), "app", "globals.css"), "utf8");

test("the admin takes its colours from the shared design tokens", () => {
  assert.match(css, /@import\s+["']@markaz\/design-tokens\/css\/portal\.css["']/);
});

test("the admin stylesheet declares no :root or .dark colour block of its own", () => {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(text, /(^|\n)\s*(:root|\.dark)\s*\{/);
  assert.doesNotMatch(text, /--(background|foreground|primary|border|ring)\s*:/);
});
