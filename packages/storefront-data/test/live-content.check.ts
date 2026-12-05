/*
 * S11-B9d2 (D-130) THE GUARD: a live store shows only its seller's content. Nothing the platform or a theme wrote, drew or filmed may reach a shopper.
 *
 *  1. No theme's entry point can reach its src/demo (sample sections, demo catalogue), so none of it is bundled into the storefront.
 *  2. No theme file outside src/demo names a remote picture or film, a demo file, or one of the invented promises that used to be there.
 *  3. The storefront imports nothing from the Theme Lab or a theme's demo, and never hands a theme the lab's film or sample.
 *  4. The storefront's public folder holds only the files a live store needs.
 *  5. Every part that depends on the seller's data is left out when the data is missing.
 *
 * Reads source files as text. From packages/storefront-data run:  npx tsx test/live-content.check.ts   (or: pnpm test)
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { aboutOf, categoryBannerOf, heroPicturesOf, heroWordsOf, introOf } from "../src/domain/store-content";
import { storeFacts } from "../src/domain/store-facts";
import { settingsPageOf, storePageLinks } from "../src/domain/store-pages";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const text = (...parts: string[]): string => readFileSync(join(root, ...parts), "utf8");
const rel = (file: string): string => relative(root, file).split("\\").join("/");

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const THEMES = ["stiletto", "milli", "rang", "noor"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name === ".next") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}
const code = (dir: string): string[] => files(dir).filter((file) => /\.(ts|tsx|css|mjs|js|json)$/.test(file));

/** The files a source file imports from its own package (relative imports and re-exports only). */
function localImports(file: string): string[] {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)].flatMap((match) => {
    const base = resolve(dirname(file), match[1] as string);
    const found = [base, base + ".ts", base + ".tsx", join(base, "index.ts"), join(base, "index.tsx")].find((path) => existsSync(path) && statSync(path).isFile());
    return found ? [found] : [];
  });
}

check("no theme's entry point reaches src/demo", () => {
  for (const theme of THEMES) {
    const entry = join(root, "themes", theme, "src", "index.ts");
    const seen = new Set<string>();
    const stack = [entry];
    while (stack.length > 0) {
      const file = stack.pop()!;
      if (seen.has(file)) continue;
      seen.add(file);
      assert.equal(/\/src\/demo\//.test(rel(file)), false, theme + " reaches " + rel(file));
      stack.push(...localImports(file));
    }
    assert.ok(seen.size > 10, theme + ": the graph was walked");
  }
});

/** Remote media, demo files and the promises and sample words that were removed. */
const PLATFORM_CONTENT = /unsplash|res\.cloudinary|\.mp4|theme-assets\/|nationwide|worldwide|premium quality|100% secure|discreet|atelier|new in the shop|everyday essentials|everyday comfort|shop pay|best sellers|most loved|canada \(cad|sign up and save/i;
const ALLOWED = new Set(["themes/stiletto/src/adapters/images.ts"]);

check("no theme file outside src/demo carries platform pictures, films or invented words", () => {
  for (const theme of THEMES) {
    for (const file of code(join(root, "themes", theme, "src"))) {
      const path = rel(file);
      if (path.includes("/src/demo/")) continue;
      const source = readFileSync(file, "utf8");
      if (ALLOWED.has(path)) {
        assert.deepEqual([...source.matchAll(/["'](\/theme-assets\/[^"']+)["']/g)].map((match) => match[1]), ["/theme-assets/stiletto/placeholder.svg"], path);
        continue;
      }
      assert.equal(PLATFORM_CONTENT.test(source), false, path + ": " + (PLATFORM_CONTENT.exec(source)?.[0] ?? ""));
      assert.equal(/href=["']#["']|href: ["']#["']/.test(source), false, path + ": a dead link");
    }
  }
});

check("the guard itself can fail", () => {
  assert.ok(PLATFORM_CONTENT.test("https://images.unsplash.com/x") && PLATFORM_CONTENT.test("CASH ON DELIVERY NATIONWIDE") && PLATFORM_CONTENT.test("/theme-assets/milli/video/hero.mp4"));
});

check("the storefront imports nothing from the lab or a theme's demo, and never gives a theme the lab's film or sample", () => {
  for (const file of code(join(root, "apps", "storefront")).filter((path) => /\.(ts|tsx|mjs)$/.test(path) && !/[\\/]test[\\/]/.test(path))) {
    const source = readFileSync(file, "utf8");
    assert.equal(/apps\/theme-lab|@markaz\/theme-lab|@markaz\/theme-[a-z]+\/demo|src\/demo/.test(source), false, rel(file));
    assert.equal(/heroMedia|themeSample/.test(source), false, rel(file) + " must not set the lab's fields");
  }
});

check("the storefront's public theme files are only the ones a live store needs", () => {
  const folder = join(root, "apps", "storefront", "public", "theme-assets");
  assert.deepEqual(existsSync(folder) ? files(folder).map(rel).sort() : [], ["apps/storefront/public/theme-assets/stiletto/placeholder.svg"]);
});

check("the platform's default About and Contact copy is gone", () => {
  assert.equal(existsSync(join(root, "apps", "storefront", "lib", "content-pages.ts")), false);
  assert.equal(/unsplash/.test(text("apps", "storefront", "next.config.mjs")), false);
});

// --------------------------------------------------------------------------------------------------------------- missing data hides the part

const bare = { name: "Zara", tagline: null, about: null, description: null, bannerUrl: null, themeConfig: null };

check("a store with nothing written: its name only; no line, no button, no picture, no About, no banner", () => {
  assert.deepEqual(heroWordsOf(bare, false), { title: "Zara", subtitle: null, button: null });
  assert.deepEqual(heroPicturesOf(bare), { wide: null, phone: null });
  assert.equal(aboutOf(bare), null);
  assert.equal(introOf(bare), null);
  assert.equal(categoryBannerOf([], []), null);
  assert.equal(settingsPageOf("about", { aboutTitle: null, aboutText: "  ", aboutImageUrl: null }), null);
  assert.equal(settingsPageOf("shipping", null), null);
});

check("the seller's words are used as they are; the plain button only when there is something to sell", () => {
  assert.deepEqual(heroWordsOf(bare, true).button, { label: "Shop all", href: "/products" });
  const own = heroWordsOf({ ...bare, tagline: "Made here", themeConfig: { heroTitle: "Eid", heroCtaLabel: "See", heroCtaLink: "/collections" } as never }, false);
  assert.deepEqual(own, { title: "Eid", subtitle: "Made here", button: { label: "See", href: "/collections" } });
});

check("a category banner is only a picture the seller uploaded, never a product's picture borrowed for the category", () => {
  const category = (slug: string, url: string | null) => ({ id: slug, slug, name: slug, image: url ? { url, alt: slug } : null, productCount: 1, href: "/collections/" + slug });
  const products = [{ image: { url: "p1", alt: "" } }] as never;
  assert.equal(categoryBannerOf([category("a", "p1"), category("b", null)], products), null);
  assert.equal(categoryBannerOf([category("a", "p1"), category("c", "banner")], products)?.slug, "c");
});

check("About and Contact come from the store: an About page and its link only when there is About text; Contact always", () => {
  assert.deepEqual(storePageLinks([], null), [{ label: "Contact", href: "/pages/contact" }]);
  const words = { aboutTitle: null, aboutText: "We started in 2019.", aboutImageUrl: null };
  assert.deepEqual(storePageLinks([{ label: "Our story", href: "/pages/about" }], words), [{ label: "Our story", href: "/pages/about" }, { label: "Contact", href: "/pages/contact" }]);
  assert.deepEqual(settingsPageOf("about", words), { title: "About us", body: "We started in 2019.", imageUrl: null });
});

check("a delivery that costs nothing is never said to be added at checkout", () => {
  const fee = storeFacts(null, { cod: false, deliveryLabel: "Free delivery" }).find((fact) => fact.id === "fee");
  assert.equal(fee?.text, "No delivery charge");
  assert.equal(storeFacts(null, { cod: false, deliveryLabel: "Delivery Rs 250" })[0]?.text, "Added at checkout");
});

check("every theme draws the colour block when there is no picture, and its film only from the host", () => {
  for (const theme of ["milli", "rang", "noor"]) {
    const hero = text("themes", theme, "src", "components", "hero.tsx");
    assert.match(hero, /data-hero="colour"/, theme);
    assert.match(hero, /heroWordsOf\(store, products\.length > 0\)/, theme);
    assert.match(hero, /store\??\.heroMedia \?\? null/, theme);
    assert.match(hero, /if \(!image && !media\) return <ColourHero words=\{words\} \/>;/, theme);
  }
  assert.match(text("themes", "stiletto", "src", "components", "hero", "Hero.tsx"), /const plain = !imageSrc && !videoSrc;/);
  assert.match(text("themes", "stiletto", "src", "sections", "HomePage.tsx"), /\{videoStory \? <VideoStory \{\.\.\.videoStory\} \/> : null\}/);
  assert.match(text("themes", "stiletto", "src", "components", "showcase", "ProductShowcase.tsx"), /\{banner \? <BannerPanel banner=\{banner\} \/> : null\}/);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");
