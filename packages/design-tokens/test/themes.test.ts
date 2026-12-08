import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error plain .mjs files without types
import { THEME_IDS as FILE_IDS, REQUIRED_COLOR_TOKENS, REQUIRED_OTHER_TOKENS, loadTheme, parseBlocks } from '../scripts/load-themes.mjs';
// @ts-expect-error plain .mjs files without types
import { runChecks } from '../scripts/checks.mjs';
// @ts-expect-error plain .mjs files without types
import { generatedFiles } from '../scripts/build.mjs';
import fs from 'node:fs';
import {
  DEFAULT_THEME_ID, THEME_IDS, THEMES, formatThemeCookie, isThemeId, parseThemeCookie, resolveTheme, themeCookieAssignment, themeCookieRemoval, themeHtmlAttributes,
} from '../src/index';

test('the TS list and the CSS files name the same four themes, in the same order', () => {
  assert.deepEqual([...THEME_IDS], [...FILE_IDS]);
  assert.deepEqual(THEMES.map((t) => t.id), [...THEME_IDS]);
  assert.equal(DEFAULT_THEME_ID, 'amber-minimal');
});

for (const id of FILE_IDS as string[]) {
  for (const mode of ['light', 'dark'] as const) {
    test(`${id} ${mode} defines every required token`, () => {
      const tokens = loadTheme(id)[mode] as Record<string, string>;
      const missing = [...REQUIRED_COLOR_TOKENS, ...REQUIRED_OTHER_TOKENS].filter((name: string) => tokens[name] === undefined || tokens[name] === '');
      assert.deepEqual(missing, [], `${id} ${mode} is missing: ${missing.join(', ')}`);
    });
  }
}

test('no colour-theme file names a font family: fonts are the pairing\'s job alone', () => {
  const files = [
    ...(FILE_IDS as string[]).flatMap((id) => [`../themes/upstream/${id}.css`, `../themes/overrides/${id}.css`]),
    '../themes/derived.css', '../themes/default.css', '../themes/index.css',
  ];
  for (const file of files) {
    const css = fs.readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /--font-|font-family|@font-face/, file);
  }
});

test('upstream files use only [data-theme] selectors, overrides use only the same two selectors', () => {
  for (const id of FILE_IDS as string[]) {
    for (const folder of ['upstream', 'overrides']) {
      const css = fs.readFileSync(new URL(`../themes/${folder}/${id}.css`, import.meta.url), 'utf8');
      for (const b of parseBlocks(css) as Array<{ selector: string }>) {
        assert.ok(b.selector === `[data-theme="${id}"]` || b.selector === `[data-theme="${id}"].dark`, `${folder}/${id}: ${b.selector}`);
      }
    }
  }
});

test('every override says why (a comment line before each block of fixes)', () => {
  for (const id of FILE_IDS as string[]) {
    const css = fs.readFileSync(new URL(`../themes/overrides/${id}.css`, import.meta.url), 'utf8');
    const declarations = css.split('\n').filter((l) => /^\s+--[\w-]+:/.test(l)).length;
    const comments = (css.match(/\/\*/g) ?? []).length;
    assert.ok(declarations > 0 && comments >= 4, `${id}: ${comments} comments for ${declarations} declarations`);
  }
});

test('the contrast guard passes on the real files and checks all 8 sets', () => {
  const { failures, rows } = runChecks();
  assert.deepEqual(failures, []);
  const sets = new Set(rows.map((r: { theme: string; mode: string }) => r.theme + ' ' + r.mode));
  assert.equal(sets.size, 8);
});

test('the contrast guard fails loudly on a missing token (no false pass)', () => {
  const dir = fs.mkdtempSync(new URL('../.tmp-', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  try {
    for (const sub of ['upstream', 'overrides']) {
      fs.mkdirSync(`${dir}/themes/${sub}`, { recursive: true });
      for (const id of FILE_IDS as string[]) {
        let css = fs.readFileSync(new URL(`../themes/${sub}/${id}.css`, import.meta.url), 'utf8');
        if (sub === 'overrides' && id === 'caffeine') css = css.replace(/\s*--primary-ink:[^;]*;/g, '');
        fs.writeFileSync(`${dir}/themes/${sub}/${id}.css`, css);
      }
    }
    fs.copyFileSync(new URL('../themes/derived.css', import.meta.url), `${dir}/themes/derived.css`);
    const { failures } = runChecks({ root: dir });
    assert.ok(failures.some((f: string) => f.includes('caffeine') && f.includes('primary-ink')), failures.join('\n'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the generated files are in step with the theme files', () => {
  for (const [file, content] of generatedFiles() as Array<[string, string]>) {
    assert.equal(fs.readFileSync(file, 'utf8'), content, `${file} is out of date: run node scripts/build.mjs`);
  }
});

test('every theme has 5 swatches in light and in dark', () => {
  for (const t of THEMES) {
    assert.equal(t.preview.light.length, 5, t.id);
    assert.equal(t.preview.dark.length, 5, t.id);
  }
});

test('theme cookie: whitelist only', () => {
  assert.deepEqual(parseThemeCookie('caffeine.dark'), { theme: 'caffeine', mode: 'dark' });
  assert.deepEqual(parseThemeCookie('claude.'), { theme: 'claude', mode: null });
  assert.deepEqual(parseThemeCookie('.system'), { theme: null, mode: 'system' });
  assert.deepEqual(parseThemeCookie('"><script>.dark'), { theme: null, mode: 'dark' });
  assert.deepEqual(parseThemeCookie('caffeine.dark.extra'), { theme: null, mode: null });
  assert.deepEqual(parseThemeCookie(undefined), { theme: null, mode: null });
  assert.equal(formatThemeCookie({ theme: 'candyland', mode: 'light' }), 'candyland.light');
  assert.equal(isThemeId('stiletto'), false);
});

test('priority: user cookie, then platform default, then amber-minimal', () => {
  assert.equal(resolveTheme({ cookie: 'caffeine.dark', platform: 'claude' }), 'caffeine');
  assert.equal(resolveTheme({ cookie: '.dark', platform: 'claude' }), 'claude');
  assert.equal(resolveTheme({ cookie: null, platform: 'nonsense' }), 'amber-minimal');
  assert.equal(resolveTheme({}), 'amber-minimal');
  assert.deepEqual(themeHtmlAttributes({ cookie: 'candyland.dark' }), { 'data-theme': 'candyland', darkClass: true });
  assert.deepEqual(themeHtmlAttributes({ cookie: 'candyland.system' }), { 'data-theme': 'candyland', darkClass: false });
});

test('"Use platform default" removes the cookie: same name and path, expired, and the next page falls back to the platform theme', () => {
  const set = themeCookieAssignment({ theme: 'claude', mode: 'dark' });
  const removal = themeCookieRemoval();
  assert.match(set, /^mz-theme=claude\.dark; Path=\/; Max-Age=\d+/);
  assert.equal(removal, 'mz-theme=; Path=/; Max-Age=0; SameSite=Lax');
  assert.equal(themeCookieRemoval(true).endsWith('; Secure'), true);
  // With no cookie the platform default wins, and an empty cookie value is ignored.
  assert.equal(resolveTheme({ cookie: '', platform: 'caffeine' }), 'caffeine');
  assert.equal(resolveTheme({ cookie: undefined, platform: 'caffeine' }), 'caffeine');
});
