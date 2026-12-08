/*
 * Sprint 11 (S11-B3, EP-35.US02.T06): the guard of the theme registration places and of every theme's demo catalogue.
 *
 *  1. Every installed theme in the platform manifest is present in ALL the places a theme must be registered: the storefront's loader map (LOADERS), the
 *     error and not-found states (themed-state STATES), the font registry (theme-fonts), next.config transpilePackages, the storefront package.json, and the
 *     appearance table (THEME_APPEARANCE). A missing entry can never again silently show Stiletto's error look. And nothing is registered that the manifest
 *     does not have.
 *  2. The demo catalogue contract: the MockFixtures shape is validated with the live wire schemas; every installed theme's demo (themes/<slug>/src/demo,
 *     exporting `demo`) must pass, and a deliberately wrong shape must fail.
 *
 * Reads source files as text, so no Next.js runtime is needed. From packages/storefront-data run:
 *
 *   npx tsx test/theme-registration.check.ts        (or: pnpm test)
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { THEME_APPEARANCE } from "@markaz/contracts/theme-config";
import { parseThemeTokenCss, themeTokenProblems } from "@markaz/contracts/theme-tokens";
import { getThemeEntry, listInstalledThemes, THEME_SLUGS } from "@markaz/platform-kit/themes";
import { mockFixturesProblems } from "../src/transport/fixtures-schema";
import { mockProduct } from "../src/transport/mock";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const text = (...parts: string[]): string => readFileSync(join(root, ...parts), "utf8");

const checks: Array<[string, () => void | Promise<void>]> = [];
const check = (name: string, run: () => void | Promise<void>): void => {
  checks.push([name, run]);
};

const installed = listInstalledThemes().map((entry) => entry.slug);
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The keys of an object literal `const NAME ... = { key: ..., }` in a source file, top level only. */
function objectKeys(source: string, name: string): string[] {
  const start = source.search(new RegExp("const " + escape(name) + "\\b[^=]*=\\s*\\{"));
  assert.ok(start >= 0, name + " not found");
  let depth = 0;
  let body = "";
  for (let i = source.indexOf("{", start); i < source.length; i += 1) {
    const char = source[i];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 1 && char !== "{") body += char;
    else if (depth > 1) body += " ";
    if (depth === 0) break;
  }
  return [...body.matchAll(/(?:^|[,\n])\s*["']?([a-z0-9-]+)["']?\s*:/g)].map((match) => match[1] as string);
}

const PLACES: Array<{ place: string; keys: () => string[] }> = [
  { place: "apps/storefront/lib/themes.ts LOADERS", keys: () => objectKeys(text("apps", "storefront", "lib", "themes.ts"), "LOADERS") },
  { place: "apps/storefront/components/themed-state.tsx STATES", keys: () => objectKeys(text("apps", "storefront", "components", "themed-state.tsx"), "STATES") },
  { place: "apps/storefront/lib/theme-fonts.ts themeFonts", keys: () => objectKeys(text("apps", "storefront", "lib", "theme-fonts.ts"), "themeFonts") },
  {
    place: "apps/storefront/next.config.mjs transpilePackages",
    keys: () => [...text("apps", "storefront", "next.config.mjs").matchAll(/"@markaz\/theme-([a-z0-9-]+)"/g)].map((match) => match[1] as string),
  },
  {
    place: "apps/storefront/package.json dependencies",
    keys: () => Object.keys((JSON.parse(text("apps", "storefront", "package.json")) as { dependencies?: Record<string, string> }).dependencies ?? {}).filter((name) => name.startsWith("@markaz/theme-")).map((name) => name.slice("@markaz/theme-".length)),
  },
];

check("S11-B9d1: the four connected themes are the installed ones", () => {
  assert.deepEqual([...installed].sort(), ["milli", "noor", "rang", "stiletto"]);
});

check("only the active theme's stylesheet: a theme's own CSS import is replaced, and each theme has one lazy sheet the tenant layout renders", () => {
  assert.match(text("apps", "storefront", "next.config.mjs"), /NormalModuleReplacementPlugin\(\/\^\\\.\\\/styles\\\//);
  assert.match(text("apps", "storefront", "next.config.mjs"), /none\.css/);
  const sheets = text("apps", "storefront", "components", "theme-stylesheet.tsx");
  for (const slug of installed) {
    assert.match(sheets, new RegExp(slug + ": dynamic\\(\\(\\) => import\\(\"\\./theme-css/" + slug + "\"\\)\\)"), slug);
    assert.ok(text("apps", "storefront", "components", "theme-css", slug + ".tsx").includes("themes/" + slug + "/src/styles/" + slug + ".css"), slug);
  }
  assert.match(text("apps", "storefront", "app", "(store)", "tenant", "[tenantKey]", "layout.tsx"), /<ThemeStylesheet slug=\{effectiveTheme\.slug\} \/>/);
});

check("the store pages never use the platform's next-themes (the theme scope owns the mode) and there is no public demo route", () => {
  // Sprint 15 phase 3: the stores and the system pages have root layouts of their own; no app/layout.tsx may wrap them again.
  assert.equal(existsSync(join(root, "apps", "storefront", "app", "layout.tsx")), false);
  for (const parts of [["app", "(store)", "layout.tsx"], ["app", "(system)", "layout.tsx"], ["app", "(store)", "tenant", "[tenantKey]", "layout.tsx"], ["components", "shared", "store-root.tsx"]]) {
    // The import or the element, not a comment that mentions the name.
    assert.equal(/from ["'](next-themes|@\/context\/app-providers)["']|<AppProviders/.test(text("apps", "storefront", ...parts)), false, parts.join("/"));
  }
  assert.equal(existsSync(join(root, "apps", "storefront", "app", "(store)", "demo")), false);
});

check("S11-B9d1: the accordions the server draws (phone footer, product details) name their own rows, so server and browser ids cannot differ", () => {
  for (const slug of ["milli", "rang", "noor"]) {
    assert.match(text("themes", slug, "src", "components", "footer.tsx"), /<Accordion idBase="footer" /, slug + " footer");
    assert.match(text("themes", slug, "src", "pages", "product.tsx"), /<Accordion idBase="details" /, slug + " product");
    const accordion = text("themes", slug, "src", "ui", "accordion.tsx");
    assert.match(accordion, /<Primitive\.Trigger \{\.\.\.named\(item\.id\)\}/, slug);
    assert.match(accordion, /<Primitive\.Content \{\.\.\.panel\(item\.id\)\}/, slug);
  }
});

check("S11-B9d1: the sitemap offers only themes a seller can choose, and an old theme demo address never redirects to itself in local development", () => {
  const sitemap = text("apps", "storefront", "app", "sitemap.ts");
  assert.match(sitemap, /listSellerThemes\(\)/);
  assert.equal(/listGalleryThemes|\/demo/.test(sitemap), false);
  const middleware = text("apps", "storefront", "middleware.ts");
  const block = middleware.slice(middleware.indexOf("labels[0] === 'theme'"));
  assert.match(block, /rootDomain\.includes\('localhost'\)[\s\S]*NextResponse\.rewrite/);
  assert.match(block, /redirectTo\('https:\/\/' \+ rootDomain \+ target, 307\)/);
});

for (const { place, keys } of PLACES) {
  check("every installed theme is registered in " + place + ", and nothing else is", () => {
    const found = keys();
    for (const slug of installed) assert.ok(found.includes(slug), slug + " is missing from " + place);
    for (const slug of found) assert.ok(THEME_SLUGS.includes(slug as never) && installed.includes(slug), slug + " is in " + place + " but not an installed manifest theme");
  });
}

check("THEME_APPEARANCE has every installed theme, and only manifest themes (a theme being built in the Theme Lab may be there before it is installed)", () => {
  const appearance = Object.keys(THEME_APPEARANCE);
  for (const slug of installed) assert.ok(appearance.includes(slug), slug + " is missing from THEME_APPEARANCE");
  for (const slug of appearance) {
    assert.ok(THEME_SLUGS.includes(slug as never), slug + " is in THEME_APPEARANCE but not in the manifest");
    assert.notEqual(getThemeEntry(slug)?.status, "archived", slug + " is archived");
  }
});

check("every theme in THEME_APPEARANCE can be opened in the Theme Lab (apps/theme-lab lib/theme-slugs.ts and lib/themes.ts)", () => {
  const slugs = text("apps", "theme-lab", "lib", "theme-slugs.ts");
  const loaders = objectKeys(text("apps", "theme-lab", "lib", "themes.ts"), "LAB_THEMES");
  for (const slug of Object.keys(THEME_APPEARANCE)) {
    assert.match(slugs, new RegExp('"' + escape(slug) + '"'), slug + " is missing from the lab's theme slugs");
    assert.ok(loaders.includes(slug), slug + " is missing from the lab's loaders");
  }
});

check("the key reader itself sees a missing entry (the guard can fail)", () => {
  const source = "const LOADERS: Record<string, Loader> = {\n  stiletto: () => import(\"@markaz/theme-stiletto\"),\n};";
  assert.deepEqual(objectKeys(source, "LOADERS"), ["stiletto"]);
  assert.equal(objectKeys("const STATES = {\n  sample: { Unavailable: x, NotFound: y },\n};", "STATES").includes("stiletto"), false);
});

check("every installed theme has a theme package with a test script", () => {
  for (const slug of installed) {
    const file = join(root, "themes", slug, "package.json");
    assert.ok(existsSync(file), "themes/" + slug + "/package.json");
    const pkg = JSON.parse(readFileSync(file, "utf8")) as { name?: string; scripts?: Record<string, string> };
    assert.equal(pkg.name, "@markaz/theme-" + slug);
    assert.ok(pkg.scripts?.test, slug + " has a test script (CO-101)");
  }
});

// --------------------------------------------------------------------------------------------------------------- the demo catalogue contract

const LAWN = {
  id: "p1",
  slug: "lawn-suit",
  title: "Lawn suit",
  currency: "PKR",
  price: 2500,
  compareAtPrice: null,
  stockStatus: "in_stock",
  primaryImage: { url: "https://res.cloudinary.com/demo/lawn.jpg", alt: "Lawn suit" },
  categories: [{ id: "c1", slug: "lawn", name: "Lawn" }],
  avgRating: 0,
  reviewCount: 0,
  description: null,
  highlights: [],
  images: [],
  videos: [],
  seo: { title: null, description: null, imageUrl: null },
  tags: [],
  categorySlugs: ["lawn"],
  deliveryCharge: 250,
};
// mockProduct adds the default variant, exactly as a theme's fixtures do.
const good = { products: [mockProduct(LAWN as never)] };

check("a fixtures object with the live shape passes", () => {
  assert.deepEqual(mockFixturesProblems(good), []);
});

check("a deliberately wrong shape fails, naming the path", () => {
  const product = good.products[0] as unknown as Record<string, unknown>;
  const wrongPrice = { products: [{ ...product, price: "2500" }] };
  assert.ok(mockFixturesProblems(wrongPrice).some((problem) => problem.path.startsWith("products.0.price")));
  const noSlug = { products: [{ ...product, slug: undefined }] };
  assert.ok(mockFixturesProblems(noSlug).some((problem) => problem.path.startsWith("products.0.slug")));
  assert.ok(mockFixturesProblems({ products: [] }).length > 0, "a demo needs a product");
  assert.ok(mockFixturesProblems({ products: [product, product] }).some((problem) => /duplicate/.test(problem.message)));
  assert.ok(mockFixturesProblems({ ...good, reviews: { "no-such-product": [] } }).some((problem) => problem.path === "reviews.no-such-product"));
  assert.ok(mockFixturesProblems(null).length > 0);
});

check("every installed theme's demo catalogue (themes/<slug>/src/demo, exporting demo) has the live shape", async () => {
  for (const slug of installed) {
    const file = join(root, "themes", slug, "src", "demo", "index.ts");
    assert.ok(existsSync(file), "themes/" + slug + "/src/demo/index.ts");
    const mod = (await import(pathToFileURL(file).href)) as { demo?: { fixtures?: unknown } };
    assert.ok(mod.demo?.fixtures, slug + " exports demo.fixtures");
    assert.deepEqual(mockFixturesProblems(mod.demo.fixtures), [], slug + " demo fixtures");
  }
});

// --------------------------------------------------------------------------------------------------------------- the Theme Standard tokens (S11-B5)

// D-129: every theme with a dark mode (Stiletto too now), not only the shadcn-token ones.
check("every theme with dark mode keeps its colours in ONE token file with light and dark sets, 6 to 8 tuned accents, all AA", () => {
  assert.ok(THEME_APPEARANCE.stiletto?.modes.includes("dark"), "Stiletto is checked");
  for (const [slug, appearance] of Object.entries(THEME_APPEARANCE)) {
    if (!appearance.modes.includes("dark")) continue;
    const file = join(root, "themes", slug, "src", "styles", "tokens.css");
    assert.ok(existsSync(file), "themes/" + slug + "/src/styles/tokens.css");
    assert.ok(appearance.modes.includes("light") && appearance.modes.includes("dark"), slug + " has light and dark");
    const offered = appearance.accents.filter((accent) => accent !== "default");
    assert.ok(offered.length >= 6 && offered.length <= 8, slug + " offers 6 to 8 accents");
    const tuned = appearance.accentTokens ?? {};
    for (const accent of offered) assert.ok(tuned[accent as keyof typeof tuned], slug + " tunes accent " + accent);
    const accents = Object.fromEntries(offered.map((accent) => [accent, tuned[accent as keyof typeof tuned]!]));
    assert.deepEqual(themeTokenProblems(parseThemeTokenCss(readFileSync(file, "utf8")), accents), [], slug + " tokens");
  }
});

check("no colour outside the token file: a theme with dark mode carries no hex, rgb() or oklch() literal in components and pages", () => {
  for (const [slug, appearance] of Object.entries(THEME_APPEARANCE)) {
    if (!appearance.modes.includes("dark")) continue;
    const src = join(root, "themes", slug, "src");
    const stack = [src];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (name !== "styles" && name !== "demo") stack.push(path);
          continue;
        }
        if (!/\.(ts|tsx|css)$/.test(name)) continue;
        const source = readFileSync(path, "utf8");
        // A hex colour is # and 3 to 8 hex digits NOT followed by another word character (so "#feedback" or "#add-to-cart" anchors do not count).
        assert.equal(/#[0-9a-fA-F]{3,8}(?![\w-])|\brgba?\(|\boklch\(|\bhsla?\(/.test(source), false, path.slice(root.length) + " has a colour literal");
      }
    }
  }
});

(async () => {
  for (const [name, run] of checks) {
    await run();
    console.log("ok - " + name);
  }
  console.log(checks.length + " checks passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
