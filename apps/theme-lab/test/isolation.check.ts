/*
 * Theme Lab (S11-B4, EP-35.US03.T01): the lab stays local. Port 3100; no app imports it; it is out of the root build, the CI build matrix and Vercel
 * deploys; it reads no env and no .env; its code makes no network call (the only fetch is the screenshot script, to the local lab). Its theme list and
 * slug list agree. Run: npx tsx test/isolation.check.ts (or pnpm test).
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { LAB_THEMES } from "../lib/themes";
import { LAB_THEME_SLUGS } from "../lib/theme-slugs";

const here = dirname(fileURLToPath(import.meta.url));
const lab = join(here, "..");
const root = join(lab, "..", "..");
const text = (...parts: string[]): string => readFileSync(join(...parts), "utf8");

function files(dir: string, extensions: RegExp, skip: RegExp = /node_modules|\.next|screenshots/): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (skip.test(path)) continue;
    if (statSync(path).isDirectory()) out.push(...files(path, extensions, skip));
    else if (extensions.test(name)) out.push(path);
  }
  return out;
}

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

check("the lab is its own app on port 3100 with its own dev script", () => {
  const pkg = JSON.parse(text(lab, "package.json")) as { name: string; private: boolean; scripts: Record<string, string> };
  assert.equal(pkg.name, "@markaz/theme-lab");
  assert.equal(pkg.private, true);
  assert.match(pkg.scripts.dev ?? "", /next dev -p 3100/);
});

check("no other app or package imports the lab", () => {
  for (const dir of ["apps", "packages", "themes"]) {
    for (const file of files(join(root, dir), /\.(ts|tsx|mjs|js|json)$/)) {
      if (file.startsWith(lab)) continue;
      const source = readFileSync(file, "utf8");
      // S11-B10: the package name anywhere (a dependency or an import), and the lab's folder in any import, require or export specifier. A check that only
      // READS a lab file as text to test it (packages/storefront-data/test/host-strip.check.ts reads the lab layout) imports nothing.
      assert.equal(/["']@markaz\/theme-lab["']|(?:from|import|require)\s*\(?\s*["'][^"']*apps\/theme-lab\//.test(source), false, relative(root, file));
    }
  }
});

check("the import rule above sees an import of the lab, by name or by folder", () => {
  const rule = /["']@markaz\/theme-lab["']|(?:from|import|require)\s*\(?\s*["'][^"']*apps\/theme-lab\//;
  for (const bad of ['import x from "@markaz/theme-lab";', 'import { y } from "../../apps/theme-lab/lib/x";', 'const z = await import("../apps/theme-lab/x");', 'require("../../apps/theme-lab/y")']) assert.equal(rule.test(bad), true, bad);
  assert.equal(rule.test('const LAB_LAYOUT = "apps/theme-lab/app/(preview)/layout.tsx";'), false);
});

check("the lab is out of the root build, the CI build matrix and Vercel deploys", () => {
  const rootPkg = JSON.parse(text(root, "package.json")) as { scripts: Record<string, string> };
  assert.match(rootPkg.scripts.build ?? "", /--filter=!@markaz\/theme-lab/);
  const ci = text(root, ".github", "workflows", "ci.yml");
  const matrix = ci.slice(ci.indexOf("matrix:"), ci.indexOf("env:", ci.indexOf("matrix:")));
  assert.equal(matrix.includes("theme-lab"), false, "not in the build matrix");
  const vercel = JSON.parse(text(lab, "vercel.json")) as { git?: { deploymentEnabled?: boolean }; ignoreCommand?: string };
  assert.equal(vercel.git?.deploymentEnabled, false);
  assert.equal(vercel.ignoreCommand, "exit 0");
});

check("the lab's code reads no env, no .env and makes no network call; images allow no remote host", () => {
  const code = files(lab, /\.(ts|tsx|mjs)$/, /node_modules|\.next|screenshots|[\\/]test[\\/]|[\\/]scripts[\\/]/);
  assert.ok(code.length > 10);
  for (const file of code) {
    const source = readFileSync(file, "utf8");
    assert.equal(/process\.env/.test(source), false, relative(lab, file) + " reads env");
    assert.equal(/\bfetch\(/.test(source), false, relative(lab, file) + " calls fetch");
  }
  assert.equal(existsSync(join(lab, ".env")), false);
  assert.match(text(lab, "next.config.mjs"), /remotePatterns: \[\]/);
  const shots = text(lab, "scripts", "screenshots.mjs");
  assert.match(shots, /localhost\|127\\.0\\.0\\.1/, "the screenshot script refuses any address but the local lab");
});

check("the screenshots folder is git-ignored", () => {
  assert.match(text(lab, ".gitignore"), /^screenshots\/$/m);
});

check("the lab's theme loaders and its slug list agree, and themes come from the shared workspace packages", () => {
  assert.deepEqual(Object.keys(LAB_THEMES).sort(), [...LAB_THEME_SLUGS].sort());
  const pkg = JSON.parse(text(lab, "package.json")) as { dependencies: Record<string, string> };
  for (const slug of LAB_THEME_SLUGS) assert.equal(pkg.dependencies["@markaz/theme-" + slug], "workspace:*", slug);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
