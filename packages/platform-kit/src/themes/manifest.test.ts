import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as manifest from "./manifest";
import {
  DEFAULT_THEME_SLUG,
  NEW_STORE_THEME_SLUG,
  THEME_MANIFEST,
  THEME_OPTIONS,
  THEME_SLUGS,
  getThemeEntry,
  isSellerThemeSlug,
  isThemeSlug,
  listGalleryThemes,
  listInstalledThemes,
  listSellerThemes,
  resolveRenderTheme,
  themeSupportsCardCheckout,
} from "./manifest";
import { checkStoreSlug } from "../reservation";

describe("theme manifest", () => {
  it("S11-B1 (D-127): holds exactly Stiletto, farooq (coming soon) and the two archived legacy slugs; the removed themes are gone", () => {
    assert.deepEqual([...THEME_SLUGS].sort(), ["farooq", "milli", "minimal", "noor", "perfecto", "rang", "stiletto"]);
    assert.deepEqual(THEME_OPTIONS.map((option) => option.value).sort(), ["farooq", "milli", "minimal", "noor", "perfecto", "rang", "stiletto"]);
    assert.deepEqual(listGalleryThemes().map((entry) => entry.slug).sort(), ["farooq", "milli", "noor", "rang", "stiletto"]);
  });

  it("has unique slugs, each a valid store slug", () => {
    assert.equal(new Set(THEME_SLUGS).size, THEME_SLUGS.length);
    for (const slug of THEME_SLUGS) {
      assert.deepEqual(checkStoreSlug(slug, { allowReserved: true }), { ok: true }, slug);
    }
  });

  it("makes the default an available entry", () => {
    const defaults = THEME_MANIFEST.filter((entry) => entry.isDefault);
    assert.equal(defaults.length, 1);
    assert.equal(defaults[0]?.slug, DEFAULT_THEME_SLUG);
    assert.equal(getThemeEntry(DEFAULT_THEME_SLUG)?.status, "available");
  });

  it("makes Stiletto the render fallback, free, installed and selectable by sellers (D-115, D-118)", () => {
    assert.equal(DEFAULT_THEME_SLUG, "stiletto");
    assert.equal(getThemeEntry("stiletto")?.tier, "free");
    assert.equal(getThemeEntry("stiletto")?.isDefault, true);
    assert.ok(isSellerThemeSlug(DEFAULT_THEME_SLUG));
    assert.ok(listInstalledThemes().some((entry) => entry.slug === DEFAULT_THEME_SLUG));
  });

  it("S11-B9d1: lists the four connected themes for sellers", () => {
    assert.deepEqual(listSellerThemes().map((entry) => entry.slug), ["stiletto", "milli", "rang", "noor"]);
    assert.ok(!isSellerThemeSlug("not-a-theme"));
    assert.ok(!isSellerThemeSlug(undefined));
  });

  it("S11-B9d1: Milli, Rang and Noor are available, installed, offered, in the gallery and render themselves", () => {
    for (const slug of ["milli", "rang", "noor"]) {
      assert.equal(getThemeEntry(slug)?.status, "available", slug);
      assert.ok(listInstalledThemes().some((entry) => entry.slug === slug), slug);
      assert.ok(listGalleryThemes().some((entry) => entry.slug === slug), slug);
      assert.ok(isSellerThemeSlug(slug), slug);
      assert.deepEqual(resolveRenderTheme(slug), { slug, source: "store", unavailableTheme: null });
      assert.equal(getThemeEntry(slug)?.previewImage, "/theme-previews/" + slug + ".webp");
      assert.equal(themeSupportsCardCheckout(slug), false, "not flagged until a card order is tested: " + slug);
    }
  });

  it("shows Stiletto as available and farooq as coming soon only, in the gallery", () => {
    const gallery = listGalleryThemes();
    assert.equal(gallery.find((entry) => entry.slug === "stiletto")?.status, "available");
    assert.equal(gallery.find((entry) => entry.slug === "farooq")?.status, "coming_soon");
    assert.deepEqual(gallery.filter((entry) => entry.status === "available").map((entry) => entry.slug), ["stiletto", "milli", "rang", "noor"]);
  });

  it("S11-D: every built theme says what it is best for, in a few niches and one line", () => {
    for (const slug of ["stiletto", "milli", "rang"]) {
      const bestFor = getThemeEntry(slug)?.bestFor;
      assert.ok(bestFor, slug);
      assert.ok(bestFor.niches.length >= 2 && bestFor.niches.length <= 6, slug);
      assert.equal(new Set(bestFor.niches).size, bestFor.niches.length, slug);
      assert.ok(bestFor.summary.length > 0 && bestFor.summary.length <= 120, slug);
    }
  });

  it("gives Stiletto a preview image (CO-81)", () => {
    assert.equal(getThemeEntry("stiletto")?.previewImage, "/theme-previews/stiletto.svg");
  });

  it("S11-B1: renders Stiletto for a store whose theme was removed, is coming soon, archived, unknown or unset, and says so", () => {
    for (const slug of ["no-such-theme", "an-old-removed-theme"]) {
      const result = resolveRenderTheme(slug);
      assert.equal(result.slug, "stiletto", slug);
      assert.equal(result.source, "default", slug);
      assert.equal(result.unavailableTheme, slug, slug);
      assert.match(result.fallbackReason ?? "", /unknown theme/, slug);
    }
    const coming = resolveRenderTheme("farooq");
    assert.equal(coming.slug, "stiletto");
    assert.match(coming.fallbackReason ?? "", /not available yet/);
    for (const slug of ["perfecto", "minimal"]) {
      const result = resolveRenderTheme(slug);
      assert.equal(result.slug, "stiletto", slug);
      assert.equal(result.unavailableTheme, slug, slug);
    }
    for (const unset of [null, undefined, ""]) {
      const result = resolveRenderTheme(unset);
      assert.equal(result.slug, "stiletto");
      assert.equal(result.unavailableTheme, null, "a store that never chose a theme has nothing to be told");
    }
  });

  it("renders the chosen theme when it is available and loadable, and falls back when the caller cannot load it", () => {
    assert.deepEqual(resolveRenderTheme("stiletto"), { slug: "stiletto", source: "store", unavailableTheme: null });
    const notLoadable = resolveRenderTheme("stiletto", () => false);
    assert.equal(notLoadable.slug, "stiletto");
    assert.equal(notLoadable.source, "default");
    assert.match(notLoadable.fallbackReason ?? "", /not installed/);
  });

  it("creates new stores with Stiletto, an available theme (D-059)", () => {
    assert.equal(NEW_STORE_THEME_SLUG, "stiletto");
    assert.equal(getThemeEntry(NEW_STORE_THEME_SLUG)?.status, "available");
  });

  it("keeps legacy themes selectable but out of the gallery", () => {
    const gallery = listGalleryThemes().map((entry) => entry.slug);
    assert.ok(!gallery.includes("perfecto"));
    assert.ok(!gallery.includes("minimal"));
    assert.ok(gallery.includes("stiletto"));
    assert.equal(getThemeEntry("perfecto")?.status, "archived");
    assert.ok(THEME_OPTIONS.some((option) => option.value === "perfecto"));
  });

  it("labels non-live options so editors can see their state", () => {
    const labels = Object.fromEntries(THEME_OPTIONS.map((option) => [option.value, option.label]));
    assert.equal(labels.perfecto, "Perfecto (archived)");
    assert.equal(labels.farooq, "Farooq (coming soon)");
    assert.equal(labels.stiletto, "Stiletto");
  });

  it("rejects non-theme values in the type guard", () => {
    assert.equal(isThemeSlug("bazaar"), false);
    assert.equal(isThemeSlug(42), false);
  });

  it("flags card checkout support: Stiletto yes, anything without the flag or unknown no (SB-11)", () => {
    assert.equal(themeSupportsCardCheckout("stiletto"), true);
    assert.equal(themeSupportsCardCheckout("not-a-theme"), false);
    assert.equal(themeSupportsCardCheckout(undefined), false);
    for (const entry of THEME_MANIFEST) {
      if (!listInstalledThemes().some((installed) => installed.slug === entry.slug)) {
        assert.equal(themeSupportsCardCheckout(entry.slug), false, entry.slug);
      }
    }
  });
});

describe("all themes on all plans (S11-B1, owner decision 2026-11-28)", () => {
  it("the manifest no longer exports a premium theme gate", () => {
    const exported = manifest as Record<string, unknown>;
    assert.equal(exported.isPremiumTheme, undefined);
    assert.equal(exported.themePlanGate, undefined);
  });
});
