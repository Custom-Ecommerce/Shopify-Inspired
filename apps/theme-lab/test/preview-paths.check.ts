/*
 * Theme Lab: the full-screen preview route (/preview/<slug>/<path>) and the theme asset route (/theme-assets/...). Owner request at gate 1
 * (2026-11-28): each theme full screen at its own URL, a floating toggle for mode and accent, and Stiletto's logos served in the lab.
 * Run: npx tsx test/preview-paths.check.ts (or pnpm test).
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assetType, previewTarget } from "../lib/preview-paths";

const lab = join(dirname(fileURLToPath(import.meta.url)), "..");
const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

check("/preview/<slug> opens the store home, /preview/<slug>/<path> that page, with the query kept", () => {
  assert.equal(previewTarget("stiletto", [], ""), "/");
  assert.equal(previewTarget("stiletto", ["products"], ""), "/products");
  assert.equal(previewTarget("stiletto", ["products", "lawn-suit-1"], "?shot=1"), "/products/lawn-suit-1?shot=1");
  assert.equal(previewTarget("stiletto", ["search"], "?"), "/search");
});

check("a theme not in the lab is refused, and odd path parts never become a path", () => {
  assert.equal(previewTarget("nope", [], ""), null);
  assert.equal(previewTarget("Stiletto", [], ""), null);
  assert.equal(previewTarget("stiletto", ["..", "lab"], ""), "/lab");
  assert.equal(previewTarget("stiletto", ["a b", "<x>", "ok"], ""), "/ok");
});

check("theme assets: plain names with an allowed type only", () => {
  assert.equal(assetType(["stiletto", "logo", "logo.png"]), "image/png");
  assert.equal(assetType(["stiletto", "logo", "logo-light.jpeg"]), "image/jpeg");
  assert.equal(assetType(["stiletto", "placeholder.svg"]), "image/svg+xml");
  for (const bad of [[], ["..", "package.json"], ["stiletto", "..", "x.png"], [".env"], ["stiletto", "a..png"], ["stiletto", "logo.exe"], ["x/y.png"], ["stiletto", "notes.json"]]) {
    assert.equal(assetType(bad), null, JSON.stringify(bad));
  }
});

check("Stiletto's logos are the lab's own files (S11-B9d2: no live store needs them)", () => {
  for (const name of ["logo.png", "logo-light.jpeg"]) assert.ok(existsSync(join(lab, "public", "theme-assets", "stiletto", "logo", name)), name);
});

check("the full-screen pages carry the floating toggle, hidden inside the shell's frames and in screenshots", () => {
  const layout = readFileSync(join(lab, "app", "(preview)", "layout.tsx"), "utf8");
  assert.match(layout, /<LabFloatingToggle /);
  const toggle = readFileSync(join(lab, "components", "lab-floating-toggle.tsx"), "utf8");
  assert.match(toggle, /window\.self !== window\.top/);
  assert.match(toggle, /shot/);
  assert.match(readFileSync(join(lab, "scripts", "screenshots.mjs"), "utf8"), /shot=1/);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
