import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { storeSettingsUpdateSchema } from "@markaz/contracts";
import { THEME_APPEARANCE, THEME_DEFAULT_ACCENT } from "@markaz/contracts/theme-config";
import { parseThemeTokenCss } from "@markaz/contracts/theme-tokens";
import {
  THEME_PICTURES,
  accentOptions,
  chosenTheme,
  colorModeAllowed,
  draftFromSettings,
  draftPatch,
  draftProblems,
  isDraftDirty,
  pictureProblem,
  readThemeList,
  rebaseDraft,
  shownAccent,
  tabOfField,
  themeNotice,
  usesOwnColours,
  type OnlineStoreDraft,
} from "../lib/online-store-form";

// S11-B9b: the Online store page's pure logic, and a few source guards. No React, no network.

const ID = "65a0000000000000000c0001";
const THEMES = ["stiletto", "milli", "rang", "noor"];

const empty = (): OnlineStoreDraft => draftFromSettings({ themeConfig: undefined, content: undefined });

test("a store that never saved the newer fields reads empty fields and the defaults (old stores still open)", () => {
  const draft = empty();
  assert.deepEqual(
    [draft.colorMode, draft.accentPreset, draft.heroImageMobile, draft.showAbout, draft.tagline, draft.favicon, draft.aboutText, draft.openingHours, draft.footerNote],
    ["light", "default", null, true, "", null, "", "", ""],
  );
  assert.equal(draftPatch(draft, empty()), null);
});

test("a save carries only what changed, as the groups themeConfig and content, and the server schema accepts it", () => {
  const saved = empty();
  const next: OnlineStoreDraft = {
    ...saved,
    look: { ...saved.look, heroTitle: " Eid sale " },
    colorMode: "dark",
    accentPreset: "emerald",
    heroImageMobile: { id: ID, url: null },
    showAbout: false,
    tagline: "  From Lahore ",
    aboutText: "Line one\r\nLine two",
    favicon: { id: ID, url: null },
  };
  const body = draftPatch(saved, next)!;
  assert.deepEqual(body.themeConfig, { heroTitle: "Eid sale", colorMode: "dark", accentPreset: "emerald", heroImageMobile: ID, showAbout: false });
  assert.deepEqual(body.content, { tagline: "From Lahore", aboutText: "Line one\nLine two", favicon: ID });
  assert.equal(storeSettingsUpdateSchema.safeParse(body).success, true);
  assert.deepEqual(draftPatch(next, { ...next, tagline: "", favicon: null }), { content: { tagline: null, favicon: null } }, "empty text and a removed picture clear");
  assert.equal(isDraftDirty(saved, { ...saved, tagline: "   " }), false, "spaces alone are not a change");
});

test("a theme save apart from the draft keeps unsaved edits, and takes the server copy when there were none", () => {
  const saved = empty();
  const server = { ...saved, tagline: "from the server" };
  assert.equal(rebaseDraft(saved, server, empty()), server);
  const edited = { ...saved, footerNote: "mine" };
  assert.equal(rebaseDraft(saved, server, edited), edited);
});

test("problems are named like the server's fields and each leads to its tab", () => {
  const draft = { ...empty(), tagline: "<b>", footerNote: "x".repeat(201), openingHours: "x".repeat(121) };
  draft.look = { ...draft.look, heroCtaLink: "javascript:alert(1)", primaryColor: "red" };
  const problems = draftProblems(draft);
  assert.deepEqual(Object.keys(problems).sort(), ["content.footerNote", "content.openingHours", "content.tagline", "themeConfig.heroCtaLink", "themeConfig.primaryColor"]);
  assert.deepEqual(["content.tagline", "content.footerNote", "content.openingHours", "themeConfig.heroCtaLink", "themeConfig.primaryColor", "content.aboutImage", "themeConfig.heroImageMobile", "theme.activeTheme"].map(tabOfField), ["brand", "footer", "trust", "home", "appearance", "brand", "home", "theme"]);
});

test("a picture is checked before it is sent: type, size, and a browser icon's shape", () => {
  assert.equal(pictureProblem({ type: "image/jpeg", size: 1000 }), null);
  assert.match(pictureProblem({ type: "video/mp4", size: 10 })!, /JPG, PNG, WebP or GIF/);
  assert.match(pictureProblem({ type: "image/png", size: 11 * 1024 * 1024 })!, /10 MB/);
  assert.match(pictureProblem({ type: "image/jpeg", size: 10 }, { icon: true })!, /PNG or WebP/);
  assert.ok(pictureProblem({ type: "image/png", size: 10 }, { icon: true, size: { width: 400, height: 300 } }));
  assert.ok(pictureProblem({ type: "image/png", size: 10 }, { icon: true, size: { width: 100, height: 100 } }));
  assert.equal(pictureProblem({ type: "image/png", size: 10 }, { icon: true, size: { width: 512, height: 512 } }), null);
});

test("each theme offers its own accents (default and seven) with real colours; only Stiletto takes the two brand colours", () => {
  for (const slug of THEMES) {
    const options = accentOptions(slug);
    assert.deepEqual(options.map((option) => option.id), [...THEME_APPEARANCE[slug]!.accents], slug);
    assert.equal(options.length, 8, slug);
    for (const option of options) for (const pair of [option.light, option.dark]) assert.match(pair.primary, /^(oklch\(|#)/, slug + " " + option.id);
    assert.equal(shownAccent(slug, "default").light.primary, THEME_DEFAULT_ACCENT[slug]!.light.primary);
    for (const mode of ["light", "dark", "system"] as const) assert.equal(colorModeAllowed(slug, mode), true, slug + " " + mode);
  }
  assert.deepEqual(THEMES.filter(usesOwnColours), ["stiletto"]);
});

test("the default swatch of every theme is that theme's own accent in its token file", () => {
  for (const slug of THEMES) {
    const sets = parseThemeTokenCss(readFileSync(join(process.cwd(), "..", "..", "..", "themes", slug, "src", "styles", "tokens.css"), "utf8"));
    for (const mode of ["light", "dark"] as const) {
      assert.deepEqual([THEME_DEFAULT_ACCENT[slug]![mode].primary, THEME_DEFAULT_ACCENT[slug]![mode].primaryForeground], [sets[mode].primary, sets[mode]["primary-foreground"]], slug + " " + mode);
    }
  }
});

test("the chosen theme is the stored one even before it is connected; the page says what shoppers see", () => {
  const list = readThemeList({ themes: [{ slug: "stiletto", name: "Stiletto", connected: true }, { slug: "noor", name: "Noor", connected: false }, { name: "no slug" }] })!;
  assert.deepEqual(list.map((theme) => [theme.slug, theme.connected]), [["stiletto", true], ["noor", false]]);
  const slugs = list.map((theme) => theme.slug);
  assert.equal(chosenTheme({ activeTheme: "stiletto", unavailableTheme: "noor" }, slugs), "noor");
  assert.equal(chosenTheme({ activeTheme: "stiletto", unavailableTheme: "retired" }, slugs), "stiletto");
  assert.equal(chosenTheme({ activeTheme: "stiletto", unavailableTheme: null }, slugs), "stiletto");
  assert.match(themeNotice({ activeTheme: "stiletto", unavailableTheme: "noor" }, list)!, /You chose Noor\. It is not connected .* shoppers see Stiletto/);
  assert.match(themeNotice({ activeTheme: "stiletto", unavailableTheme: "retired" }, list)!, /Retired theme is no longer available/);
  assert.equal(themeNotice({ activeTheme: "stiletto", unavailableTheme: null }, list), null);
  assert.equal(readThemeList({ nope: 1 }), null);
});

test("every theme has its two card pictures, and the page puts no seller text into raw markup and nests no form", () => {
  for (const slug of THEMES) for (const path of Object.values(THEME_PICTURES[slug]!)) assert.ok(existsSync(join(process.cwd(), "public", path)), path);
  const folder = join(process.cwd(), "components", "dashboard", "online-store");
  for (const name of readdirSync(folder)) {
    const source = readFileSync(join(folder, name), "utf8");
    assert.equal(/dangerouslySetInnerHTML|innerHTML|cssText/.test(source), false, name);
    assert.equal(/url\(/.test(source), false, name + ": no CSS url() from a value");
  }
  assert.equal(/<form[\s>]/.test(readFileSync(join(folder, "OnlineStoreView.tsx"), "utf8")), false, "the featured search is the only form");
  const settings = readFileSync(join(process.cwd(), "components", "dashboard", "settings", "StoreSettingsView.tsx"), "utf8");
  assert.match(settings, /router\.replace\(href\("\/online-store"\)\)/, "Settings, Theme goes to the Online store page");
});
