import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
// @ts-expect-error plain .mjs files without types
import { FONT_APPS, fontCopies, fontsCss, fontsDefaultCss } from '../scripts/build-fonts.mjs';
import {
  DEFAULT_FONT_ID, FONT_COOKIE, FONT_FAMILIES, FONT_IDS, FONT_PAIRINGS, FONT_PUBLIC_PATH, FONT_SAMPLE, fontCookieAssignment, fontCookieRemoval, fontPreloads, isFontId,
  parseFontCookie, resolveFont,
} from '../src/index';

const read = (path: string): string => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('../themes/fonts.css');

/** The declarations of one pairing's block of the generated file (`:root[data-font="x"], [data-font-sample="x"]`). */
function tokens(id: string): Record<string, string> {
  const block = new RegExp(`:root\\[data-font="${id}"\\], \\[data-font-sample="${id}"\\] \\{\\n([\\s\\S]*?)\\n\\}`).exec(css);
  assert.ok(block, `no token block for ${id}`);
  return Object.fromEntries([...block[1]!.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!]));
}

test('five pairings, classic first and the default', () => {
  assert.deepEqual([...FONT_IDS], ['classic', 'modern', 'friendly', 'editorial', 'bold']);
  assert.deepEqual(FONT_PAIRINGS.map((p) => p.id), [...FONT_IDS]);
  assert.equal(DEFAULT_FONT_ID, 'classic');
  const faces = FONT_PAIRINGS.map((p) => [FONT_FAMILIES[p.heading].name, FONT_FAMILIES[p.text].name]);
  assert.deepEqual(faces, [['Playfair Display', 'Source Sans 3'], ['Inter', 'Inter'], ['Poppins', 'Nunito Sans'], ['Lora', 'Karla'], ['Montserrat', 'Open Sans']]);
  assert.ok(FONT_SAMPLE.heading && FONT_SAMPLE.body && FONT_SAMPLE.price === 'Rs 2,600');
  assert.match(FONT_SAMPLE.urdu, /[؀-ۿ]/);
});

const REQUIRED = ['font-heading', 'font-sans', 'font-mono', 'type-display', 'type-h1', 'type-h2', 'type-h3', 'type-body', 'type-small', 'heading-weight', 'heading-leading', 'heading-tracking', 'text-leading'];

for (const pairing of FONT_PAIRINGS) {
  test(`${pairing.id}: every font and type token, its own faces first, then Urdu, then the scaled local face`, () => {
    const set = tokens(pairing.id);
    assert.deepEqual(REQUIRED.filter((name) => !set[name]), []);
    for (const [name, key] of [['font-heading', pairing.heading], ['font-sans', pairing.text]] as const) {
      const family = FONT_FAMILIES[key];
      assert.ok(set[name]!.startsWith(`"${family.css}", "${FONT_FAMILIES.urdu.css}", "${family.css} Fallback", `), `${name}: ${set[name]}`);
    }
    assert.ok(set['font-mono']!.startsWith(`"${FONT_FAMILIES.mono.css}"`));
    for (const size of ['type-display', 'type-h1', 'type-h2', 'type-h3', 'type-body', 'type-small']) assert.match(set[size]!, /rem/);
  });
}

test('every web face swaps, has a unicode range and a file that exists; every text face has a metric-matched local fallback', () => {
  const faces = css.split('\n').filter((line) => line.startsWith('@font-face'));
  for (const face of faces.filter((line) => line.includes('url('))) {
    assert.match(face, /font-display: swap/);
    assert.match(face, /unicode-range: U\+/);
  }
  for (const [key, family] of Object.entries(FONT_FAMILIES)) {
    for (const entry of family.files) {
      assert.ok(fs.existsSync(new URL(`../fonts/${family.folder}/${entry.file}`, import.meta.url)), entry.file);
      assert.ok(css.includes(`${FONT_PUBLIC_PATH}${entry.file}`), entry.file);
    }
    if (key !== 'mono' && key !== 'urdu') {
      const fallbacks = faces.filter((line) => line.includes(`"${family.css} Fallback"`));
      assert.deepEqual(fallbacks.map((line) => /font-weight: ([\d ]+);/.exec(line)?.[1]), ['100 500', '600 900'], `${key}: a regular and a bold fallback`);
      for (const line of fallbacks) assert.match(line, /size-adjust: [\d.]+%; ascent-override: [\d.]+%; descent-override: [\d.]+%; line-gap-override: [\d.]+%/);
      assert.deepEqual([...new Set(family.files.map((entry) => entry.subset))].sort(), ['latin', 'latin-ext']);
    }
  }
});

test('the Urdu face covers Arabic script only, so it is fetched only when a page shows it', () => {
  const face = css.split('\n').find((line) => line.includes('noto-naskh-arabic-arabic'))!;
  assert.match(face, /unicode-range: U\+0600-06FF/);
  assert.doesNotMatch(face, /U\+0000/);
});

test('a licence file stands beside every font, and goes with the copy each app serves', () => {
  for (const family of Object.values(FONT_FAMILIES)) {
    assert.match(read(`../fonts/${family.folder}/LICENSE.txt`), /SIL OPEN FONT LICENSE|SIL Open Font License/i, family.name);
  }
  for (const app of FONT_APPS as string[]) {
    for (const family of Object.values(FONT_FAMILIES)) {
      assert.ok(fs.existsSync(new URL(`../../../${app}/public/mz-fonts/v1/${family.folder}-LICENSE.txt`, import.meta.url)), `${app} ${family.name}`);
    }
  }
});

test('the generated CSS and the copies in the apps are in step with the source (run build:fonts)', () => {
  assert.equal(css, fontsCss());
  assert.equal(read('../themes/fonts-default.css'), fontsDefaultCss());
  for (const { from, to } of fontCopies() as Array<{ from: string; to: string }>) {
    assert.ok(fs.readFileSync(from).equals(fs.readFileSync(to)), to);
  }
});

test('font cookie: whitelist only', () => {
  assert.equal(parseFontCookie('bold'), 'bold');
  for (const forged of ['Bold', 'bold; Path=/', '"><script>', 'inter', '', ' modern', undefined, null]) assert.equal(parseFontCookie(forged), null, String(forged));
  assert.equal(isFontId(5), false);
  assert.match(fontCookieAssignment('modern'), new RegExp(`^${FONT_COOKIE}=modern; Path=/; Max-Age=\\d+; SameSite=Lax$`));
  assert.equal(fontCookieRemoval(), 'mz-font=; Path=/; Max-Age=0; SameSite=Lax');
  assert.ok(fontCookieAssignment('bold', true).endsWith('; Secure'));
});

test('priority: user cookie, then platform default, then classic', () => {
  assert.equal(resolveFont({ cookie: 'bold', platform: 'modern' }), 'bold');
  assert.equal(resolveFont({ cookie: 'nonsense', platform: 'modern' }), 'modern');
  assert.equal(resolveFont({ cookie: null, platform: 'nonsense' }), 'classic');
  assert.equal(resolveFont({}), 'classic');
});

test('preloads name only the active pairing, latin only', () => {
  for (const pairing of FONT_PAIRINGS) {
    const urls = fontPreloads(pairing.id);
    const folders = [FONT_FAMILIES[pairing.heading].folder, FONT_FAMILIES[pairing.text].folder];
    assert.ok(urls.length >= 1 && urls.length <= 2, pairing.id);
    for (const url of urls) {
      assert.ok(folders.some((folder) => url.startsWith(`${FONT_PUBLIC_PATH}${folder}-latin-`)), url);
      assert.ok(!url.includes('latin-ext'), url);
    }
  }
  assert.deepEqual(fontPreloads('friendly'), ['/mz-fonts/v1/poppins-latin-600-normal.woff2', '/mz-fonts/v1/nunito-sans-latin-wght-normal.woff2']);
});
