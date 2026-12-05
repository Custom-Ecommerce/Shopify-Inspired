/*
 * S11-VERIFY V-05: the four themes are presentation only. Outside their demo folders no theme file fetches data, reads the environment, touches the browser's
 * storage or cookies, imports a database model or the server data layer: data reaches a theme only as typed props (ThemeModule, one contract) and through the
 * storefront-data client hooks. Every theme is built with defineTheme, so each page component is checked against the contract's prop types.
 * From packages/storefront-data run:  npx tsx test/presentation-layer.check.ts   (or: pnpm test)
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const THEMES = ["stiletto", "milli", "rang", "noor"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "demo" ? [] : files(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** What a presentation layer must never do itself. */
export const DATA_ACCESS = [
  { rule: "fetch", pattern: /\bfetch\(|XMLHttpRequest|\baxios\b|new WebSocket\(|EventSource\(/ },
  { rule: "environment", pattern: /process\.env/ },
  { rule: "storage or cookie", pattern: /\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/ },
  { rule: "database or server data layer", pattern: /from ["'](mongoose|mongodb|@markaz\/db-schemas[^"']*|@markaz\/storefront-data\/server|next\/headers)["']|createRemoteTransport|createMockTransport/ },
];

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

check("no theme file outside its demo fetches, reads env, touches storage or cookies, or imports a database or the server data layer", () => {
  for (const theme of THEMES) {
    const list = files(join(root, "themes", theme, "src"));
    assert.ok(list.length > 20, theme + ": files found");
    for (const file of list) {
      const source = readFileSync(file, "utf8");
      for (const { rule, pattern } of DATA_ACCESS) assert.equal(pattern.test(source), false, relative(root, file) + ": " + rule);
    }
  }
});

check("the rules see each kind of data access (the guard can fail)", () => {
  const samples: Record<string, string> = {
    fetch: 'const r = await fetch("/api/x");',
    environment: "const k = process.env.SECRET;",
    "storage or cookie": 'localStorage.setItem("k", "v");',
    "database or server data layer": 'import { Product } from "@markaz/db-schemas";',
  };
  for (const { rule, pattern } of DATA_ACCESS) assert.equal(pattern.test(samples[rule] as string), true, rule);
});

check("every theme is one ThemeModule made by defineTheme from the theme kit, so every page is typed by the one contract", () => {
  for (const theme of THEMES) {
    const entry = readFileSync(join(root, "themes", theme, "src", "index.ts"), "utf8");
    assert.match(entry, /import \{[^}]*defineTheme[^}]*\} from "@markaz\/storefront-theme-kit"/, theme);
    assert.match(entry, /const theme = defineTheme\(\{/, theme);
    assert.match(entry, /export default theme;/, theme);
  }
  const kit = readFileSync(join(root, "packages", "storefront-theme-kit", "src", "index.ts"), "utf8");
  assert.match(kit, /ThemeModule/);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
