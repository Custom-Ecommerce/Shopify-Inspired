/*
 * S11-A: the host notice strip. The live storefront must never show it; only the seller's preview and the Theme Lab do; no theme has any part of it, and no
 * theme's demo content says "demo" to a visitor. A source guard (no Next.js runtime): it reads the files, so a new place that renders or imports the strip
 * fails here. From packages/storefront-data run:
 *
 *   npx tsx test/host-strip.check.ts        (or: pnpm test)
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const text = (path: string): string => readFileSync(join(root, path), "utf8");
const posix = (path: string): string => relative(root, path).split("\\").join("/");

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === "screenshots") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (/\.(ts|tsx|mjs|js)$/.test(name)) out.push(path);
  }
  return out;
}

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

const TENANT_LAYOUT = "apps/storefront/app/(store)/tenant/[tenantKey]/layout.tsx";
const LAB_LAYOUT = "apps/theme-lab/app/(preview)/layout.tsx";

check("the storefront renders the strip in one place only, and only for a preview", () => {
  const layout = text(TENANT_LAYOUT);
  assert.equal(layout.split("<HostStrip").length - 1, 1, "one render site");
  assert.match(layout, /\{result\.previewToken !== null && <HostStrip kind="preview" \/>\}/);
});

check("a live visit has no preview token: it is set only when the backend says this is a preview", () => {
  assert.match(text("apps/storefront/lib/tenancy/resolve-store.ts"), /previewToken: result\.preview \? token : null/);
  const stores = text("apps/storefront/lib/api/stores.ts");
  assert.match(stores, /if \(preview === true\) return \{ kind: "active", store: data, preview: true \};/);
  assert.match(stores, /return \{ kind: "active", store: data, preview: false \};/);
});

check("only the two hosts import the strip, and the package index does not export it", () => {
  const importers = ["apps", "packages", "themes"]
    .flatMap((dir) => files(join(root, dir)))
    .filter((file) => /^\s*(?:import|export)\s[^\n]*["'][^"'\n]*host-strip["']|import\(\s*["'][^"'\n]*host-strip["']/m.test(readFileSync(file, "utf8")))
    .map(posix)
    .sort();
  assert.deepEqual(importers, [TENANT_LAYOUT, LAB_LAYOUT].sort());
});

check("no theme and not the theme kit carries the notice", () => {
  const sources = [join(root, "themes"), join(root, "packages", "storefront-theme-kit", "src")].flatMap(files);
  assert.ok(sources.length > 10);
  for (const file of sources) {
    const source = readFileSync(file, "utf8");
    assert.equal(/HostStrip|All data on this page is demo data|this is not your live store|DEMO DATA/.test(source), false, posix(file));
  }
});

check("the lab shows the demo wording above the theme", () => {
  const layout = text(LAB_LAYOUT);
  const strip = layout.indexOf('<HostStrip kind="demo" />');
  assert.ok(strip >= 0, "the strip is rendered");
  assert.ok(strip < layout.indexOf("<Layout "), "before the theme's own layout");
});

check("the strip is not focusable, speaks once and stands still for reduced motion", () => {
  const source = text("packages/storefront-data/src/host-strip.tsx");
  assert.match(source, /role="status"/);
  assert.match(source, /aria-hidden="true"/);
  assert.equal(/tabIndex|<a\s|<button|<input|position:sticky/.test(source), false);
  assert.match(source, /prefers-reduced-motion:reduce\)\{\s*\.mz-host-strip__track\{[^}]*animation:none/);
});

/** S11-D: the "Best for" row under the footer is a host row like the strip: preview and lab only, never a live shop, no part of any theme. */
check("the storefront renders the Best for row in one place only, only for a preview, after the theme", () => {
  const layout = text(TENANT_LAYOUT);
  assert.equal(layout.split("<BestForRow").length - 1, 1, "one render site");
  const row = layout.indexOf("{result.previewToken !== null && <BestForRow bestFor={getThemeEntry(effectiveTheme.slug)?.bestFor} />}");
  assert.ok(row >= 0, "guarded by the preview token");
  assert.ok(row > layout.indexOf("</StoreShell>"), "below the theme's footer");
  assert.ok(row < layout.indexOf("<PreviewBanner "), "above the preview bar's spacer");
});

check("only the two hosts import the Best for row, and no theme carries it", () => {
  const importers = ["apps", "packages", "themes"]
    .flatMap((dir) => files(join(root, dir)))
    .filter((file) => /^\s*(?:import|export)\s[^\n]*["'][^"'\n]*best-for-row["']|import\(\s*["'][^"'\n]*best-for-row["']/m.test(readFileSync(file, "utf8")))
    .map(posix)
    .sort();
  assert.deepEqual(importers, [TENANT_LAYOUT, LAB_LAYOUT].sort());
  for (const file of [join(root, "themes"), join(root, "packages", "storefront-theme-kit", "src")].flatMap(files)) {
    assert.equal(/BestForRow|mz-best-for|\bbestFor\b/.test(readFileSync(file, "utf8")), false, posix(file));
  }
});

check("the lab shows the Best for row after the theme, and the row is plain text in normal flow", () => {
  const layout = text(LAB_LAYOUT);
  assert.ok(layout.indexOf("<BestForRow ") > layout.indexOf("</Layout>"), "after the theme's own layout");
  const source = text("packages/storefront-data/src/best-for-row.tsx");
  assert.equal(/tabIndex|<a\s|<button|<input|position:\s*(sticky|fixed)|z-index/.test(source), false);
});

/** Every string a visitor could read in a demo (ids, slugs and addresses are not words on the page). */
function words(value: unknown, key = ""): string[] {
  if (typeof value === "string") return /^(id|slug|url|src|href|poster)$|Id$|Url$/.test(key) ? [] : [value];
  if (Array.isArray(value)) return value.flatMap((item) => words(item, key));
  if (value !== null && typeof value === "object") return Object.entries(value).flatMap(([name, item]) => words(item, name));
  return [];
}

check("no theme's demo content says demo", async () => {
  // Every theme folder, installed in the storefront or still only in the lab.
  const slugs = readdirSync(join(root, "themes"));
  assert.ok(slugs.includes("stiletto") && slugs.length >= 3);
  for (const slug of slugs) {
    const path = join(root, "themes", slug, "src", "demo", "index.ts");
    const { demo } = (await import(pathToFileURL(path).href)) as { demo: Record<string, unknown> };
    const found = words({ store: demo.store, nav: demo.nav, footer: demo.footer, fixtures: demo.fixtures }).filter((word) => /\bdemo\b/i.test(word));
    assert.deepEqual(found, [], slug);
  }
  assert.equal(/\bdemo\b/i.test(text("themes/stiletto/src/shared/constants/dictionary.ts")), false, "Stiletto's footer text");
});

async function main(): Promise<void> {
  for (const [name, run] of checks) {
    await run();
    console.log("ok - " + name);
  }
  console.log(checks.length + " checks passed");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
