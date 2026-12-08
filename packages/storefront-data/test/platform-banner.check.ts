/*
 * S11-B9c (D-132): the platform announcement bar. It is the HOST's: no theme has it, only the storefront's tenant layout draws it (once, above the
 * preview strip and the theme), never on checkout or an order's confirmation, and the seller has no control of it. A source guard plus the pure rules.
 * From packages/storefront-data run:
 *
 *   npx tsx test/platform-banner.check.ts        (or: pnpm test)
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { PLATFORM_BANNER_COOKIE, platformBannerCloseCookie, platformBannerClosed, platformBannerHiddenOn } from "../src/platform-banner-rules";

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
    else if (/\.(ts|tsx|mjs|js|css)$/.test(name)) out.push(path);
  }
  return out;
}

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

const TENANT_LAYOUT = "apps/storefront/app/(store)/tenant/[tenantKey]/layout.tsx";
const HOST = "apps/storefront/components/platform-banner-host.tsx";

check("never on checkout or confirmation; shown on the home page, tracking, the cart and a store page", () => {
  for (const path of ["/checkout", "/checkout/", "/checkout/pay", "/orders", "/orders/MZ-1001", "/tenant/shop/checkout", "/tenant/my.shop.pk/orders/abc"]) {
    assert.equal(platformBannerHiddenOn(path), true, path);
  }
  for (const path of ["/", "/track", "/cart", "/products", "/products/checkout", "/pages/orders-and-returns", "/checkout-guide", "/tenant/shop", "/tenant/shop/track"]) {
    assert.equal(platformBannerHiddenOn(path), false, path);
  }
});

check("closed is remembered per version, and only for a banner that can be closed", () => {
  assert.equal(platformBannerClosed("4", { dismissible: true, version: 4 }), true);
  assert.equal(platformBannerClosed("4", { dismissible: true, version: 5 }), false);
  assert.equal(platformBannerClosed(undefined, { dismissible: true, version: 4 }), false);
  assert.equal(platformBannerClosed("4", { dismissible: false, version: 4 }), false);
  const cookie = platformBannerCloseCookie(7, true);
  assert.ok(cookie.startsWith(PLATFORM_BANNER_COOKIE + "=7; Path=/; "));
  assert.match(cookie, /SameSite=Lax; Secure$/);
  assert.equal(/Domain=/.test(cookie), false, "host-only");
});

check("no theme and not the theme kit carries the banner", () => {
  const sources = [join(root, "themes"), join(root, "packages", "storefront-theme-kit", "src")].flatMap(files);
  assert.ok(sources.length > 10);
  for (const file of sources) {
    assert.equal(/platform-banner|PlatformBanner|data-platform-banner|mz-pb\b|storefrontBanner/.test(readFileSync(file, "utf8")), false, posix(file));
  }
});

check("only the storefront's host and the admin preview import the bar, and the package index does not export it", () => {
  const importers = ["apps", "packages", "themes"]
    .flatMap((dir) => files(join(root, dir)))
    .filter((file) => /^\s*(?:import|export)\s[^\n]*["']@markaz\/storefront-data\/platform-banner["']/m.test(readFileSync(file, "utf8")))
    .map(posix)
    .sort();
  assert.deepEqual(importers, ["apps/admin/frontend/components/platform-banner/banner-form.tsx", HOST].sort());
  assert.equal(/platform-banner/.test(text("packages/storefront-data/src/index.ts")), false);
});

check("the tenant layout draws it once, above the preview strip and the theme; the demo and the lab never", () => {
  const layout = text(TENANT_LAYOUT);
  assert.equal(layout.split("<PlatformBannerHost").length - 1, 1, "one render site");
  const banner = layout.indexOf("<PlatformBannerHost");
  assert.ok(banner < layout.indexOf('<HostStrip kind="preview" />'), "the platform banner comes first, then the strip");
  assert.ok(banner < layout.indexOf("<StoreShell"), "above the theme");
  for (const dir of ["apps/storefront/app/(store)/demo", "apps/storefront/app/(system)", "apps/storefront/app/(marketing)", "apps/theme-lab"]) {
    for (const file of files(join(root, dir))) assert.equal(/PlatformBannerHost|loadPlatformBanner/.test(readFileSync(file, "utf8")), false, posix(file));
  }
});

check("the host itself hides on checkout and confirmation, and the seller has no control", () => {
  assert.match(text(HOST), /const visible = !dismissed && !platformBannerHiddenOn\(pathname\);/);
  assert.match(text(HOST), /if \(!visible\) return null;/);
  for (const file of files(join(root, "apps/seller/frontend/components"))) {
    assert.equal(/storefrontBanner|platformBanner|storefront-banner/.test(readFileSync(file, "utf8")), false, posix(file));
  }
});

check("the bar is in normal flow, closes with a 44px button and stands still for reduced motion", () => {
  const source = text("packages/storefront-data/src/platform-banner.tsx");
  assert.equal(/position:(sticky|fixed)/.test(source), false);
  assert.match(source, /\.mz-pb__close\{[^}]*width:44px;height:44px/);
  assert.match(source, /aria-label="Close announcement"/);
  assert.match(source, /prefers-reduced-motion:reduce/);
  assert.match(source, /:focus-within \.mz-pb__track\{animation-play-state:paused\}/);
  assert.match(source, /dir="auto"/);
});

check("on a narrow bar: smaller type, two lines at most, the rest cut with an ellipsis, the button still easy to tap", () => {
  const source = text("packages/storefront-data/src/platform-banner.tsx");
  assert.match(source, /container-type:inline-size/);
  assert.match(source, /@container \(max-width:480px\)\{/);
  assert.match(source, /font-size:11px/);
  assert.match(source, /-webkit-line-clamp:2/);
  assert.match(source, /\[data-lines="two"\] \.mz-pb__text\{display:block;white-space:nowrap;text-overflow:ellipsis\}/);
  assert.match(source, /\.mz-pb__button::after\{[^}]*height:44px/);
  assert.match(source, /data-lines=\{urdu === null \? "one" : "two"\}/);
  // A container query cannot name a media feature: the whole block would be ignored.
  assert.equal(/@container[^{]*prefers-reduced-motion/.test(source), false);
  assert.match(source, /@media \(prefers-reduced-motion:reduce\)\{\n@container \(max-width:480px\)\{/);
});

check("the cookie policy names the cookie that remembers a closed bar", () => {
  assert.ok(text("apps/storefront/app/(marketing)/(live)/legal/cookies/page.tsx").includes(PLATFORM_BANNER_COOKIE));
});

check("every colour pair of the bar is at least 4.5:1", () => {
  const source = text("packages/storefront-data/src/platform-banner.tsx");
  const tones = [...source.matchAll(/\{ bg: "(#[0-9a-f]{6})", text: "(#[0-9a-f]{6})", line: "#[0-9a-f]{6}", pill: "(#[0-9a-f]{6})", pillText: "(#[0-9a-f]{6})" \}/g)];
  assert.equal(tones.length, 4);
  const luminance = (hex: string): number => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const v = parseInt(hex.slice(at, at + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string): number => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (high + 0.05) / (low + 0.05);
  };
  for (const [, bg, ink, pill, pillText] of tones) {
    assert.ok(ratio(bg!, ink!) >= 4.5, bg + " " + ink);
    assert.ok(ratio(pill!, pillText!) >= 4.5, pill + " " + pillText);
  }
});

let failed = 0;
for (const [name, run] of checks) {
  try {
    run();
    console.log("ok   " + name);
  } catch (error) {
    failed += 1;
    console.log("FAIL " + name);
    console.log(error instanceof Error ? error.message : String(error));
  }
}
console.log(checks.length - failed + " of " + checks.length + " checks passed");
process.exit(failed === 0 ? 0 : 1);
