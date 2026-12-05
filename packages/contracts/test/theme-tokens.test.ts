import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REQUIRED_THEME_TOKENS, contrastRatio, parseOklch, parseThemeTokenCss, themeTokenProblems } from '../src/theme-tokens';

// S11-B5 (EP-35.US04.T01): the Theme Standard's token check. A theme without dark tokens, without accents or with a failed contrast check fails.

const LIGHT = `
  --background: oklch(0.99 0.003 250); --foreground: oklch(0.30 0.02 255);
  --card: oklch(1 0 0); --card-foreground: oklch(0.30 0.02 255);
  --popover: oklch(1 0 0); --popover-foreground: oklch(0.30 0.02 255);
  --primary: oklch(0.50 0.07 205); --primary-foreground: oklch(0.99 0.003 250);
  --secondary: oklch(0.965 0.006 250); --secondary-foreground: oklch(0.35 0.02 255);
  --muted: oklch(0.97 0.004 250); --muted-foreground: oklch(0.52 0.015 255);
  --accent: oklch(0.955 0.02 205); --accent-foreground: oklch(0.36 0.05 205);
  --destructive: oklch(0.55 0.17 25); --destructive-foreground: oklch(0.99 0 0);
  --border: oklch(0.92 0.005 250); --input: oklch(0.92 0.005 250); --ring: oklch(0.50 0.07 205);
  --radius: 0.75rem; --font-sans: system-ui, sans-serif; --font-heading: system-ui, sans-serif;
  --shadow-sm: 0 1px 2px oklch(0 0 0 / 0.05); --shadow-md: 0 4px 12px oklch(0 0 0 / 0.06);`;
const DARK = `
  --background: oklch(0.20 0.012 255); --foreground: oklch(0.95 0.005 250);
  --card: oklch(0.23 0.012 255); --card-foreground: oklch(0.95 0.005 250);
  --popover: oklch(0.23 0.012 255); --popover-foreground: oklch(0.95 0.005 250);
  --primary: oklch(0.80 0.07 205); --primary-foreground: oklch(0.20 0.012 255);
  --secondary: oklch(0.27 0.012 255); --secondary-foreground: oklch(0.92 0.005 250);
  --muted: oklch(0.26 0.01 255); --muted-foreground: oklch(0.74 0.012 255);
  --accent: oklch(0.30 0.03 205); --accent-foreground: oklch(0.92 0.03 205);
  --destructive: oklch(0.68 0.17 25); --destructive-foreground: oklch(0.18 0.02 25);
  --border: oklch(0.32 0.01 255); --input: oklch(0.32 0.01 255); --ring: oklch(0.80 0.07 205);
  --radius: 0.75rem; --font-sans: system-ui, sans-serif; --font-heading: system-ui, sans-serif;
  --shadow-sm: 0 1px 2px oklch(0 0 0 / 0.3); --shadow-md: 0 4px 12px oklch(0 0 0 / 0.35);`;
const GOOD_CSS = `/* tweakcn export */\n:root {${LIGHT}\n}\n:root.dark {${DARK}\n}`;

const pair = (l: string, d: string) => ({ light: { primary: l, primaryForeground: 'oklch(0.99 0.003 250)' }, dark: { primary: d, primaryForeground: 'oklch(0.20 0.012 255)' } });
const ACCENTS = {
  sky: pair('oklch(0.50 0.09 240)', 'oklch(0.80 0.08 240)'),
  indigo: pair('oklch(0.48 0.10 280)', 'oklch(0.80 0.07 280)'),
  rose: pair('oklch(0.52 0.10 10)', 'oklch(0.82 0.07 10)'),
  amber: pair('oklch(0.52 0.09 65)', 'oklch(0.84 0.09 75)'),
  emerald: pair('oklch(0.50 0.08 160)', 'oklch(0.82 0.08 160)'),
  maroon: pair('oklch(0.46 0.10 20)', 'oklch(0.80 0.08 20)'),
};

test('oklch values parse (numbers or %), anything else does not', () => {
  assert.deepEqual(parseOklch('oklch(0.5 0.1 200)'), [0.5, 0.1, 200]);
  assert.deepEqual(parseOklch('oklch(50% 0.1 200)'), [0.5, 0.1, 200]);
  assert.deepEqual(parseOklch('oklch(0.5 0.1 200deg / 0.5)'), [0.5, 0.1, 200]);
  for (const bad of ['#ffffff', 'rgb(0 0 0)', 'oklch(1.5 0 0)', 'oklch(0.5 0.1)', 'oklch(0.5 0.1 200) ; x', 'url(x)']) assert.equal(parseOklch(bad), null, bad);
});

test('contrast: black on white is 21, white on white is 1, and the ratio is symmetric', () => {
  assert.ok(Math.abs(contrastRatio([0, 0, 0], [1, 0, 0]) - 21) < 0.1);
  assert.ok(Math.abs(contrastRatio([1, 0, 0], [1, 0, 0]) - 1) < 0.001);
  assert.equal(contrastRatio([0.3, 0.02, 255], [0.99, 0.003, 250]), contrastRatio([0.99, 0.003, 250], [0.3, 0.02, 255]));
});

test('a token file in the tweakcn shape (:root and :root.dark) passes the standard', () => {
  const sets = parseThemeTokenCss(GOOD_CSS);
  for (const name of REQUIRED_THEME_TOKENS) {
    assert.ok(sets.light[name], 'light ' + name);
    assert.ok(sets.dark[name], 'dark ' + name);
  }
  assert.deepEqual(themeTokenProblems(sets, ACCENTS), []);
  // A plain .dark block (as tweakcn writes it) is read too.
  assert.deepEqual(themeTokenProblems(parseThemeTokenCss(`:root {${LIGHT}}\n.dark {${DARK}}`), ACCENTS), []);
});

test('a theme WITHOUT dark tokens fails', () => {
  const problems = themeTokenProblems(parseThemeTokenCss(`:root {${LIGHT}}`), ACCENTS);
  assert.ok(problems.some((p) => p.mode === 'dark' && p.token === 'background' && p.problem === 'missing'));
});

test('a theme WITHOUT accents (or with fewer than six) fails', () => {
  const sets = parseThemeTokenCss(GOOD_CSS);
  assert.ok(themeTokenProblems(sets, {}).some((p) => p.token === 'accents'));
  const { sky: _sky, ...five } = ACCENTS;
  assert.ok(themeTokenProblems(sets, five).some((p) => p.token === 'accents'));
});

test('a failed contrast check fails: muted text too light, a weak accent, a missing token, a hex colour', () => {
  const weakMuted = GOOD_CSS.replace('--muted-foreground: oklch(0.52 0.015 255)', '--muted-foreground: oklch(0.80 0.01 255)');
  assert.ok(themeTokenProblems(parseThemeTokenCss(weakMuted), ACCENTS).some((p) => p.mode === 'light' && p.token === 'muted-foreground on background'));
  const weakAccent = { ...ACCENTS, sky: pair('oklch(0.85 0.05 240)', 'oklch(0.80 0.08 240)') };
  assert.ok(themeTokenProblems(parseThemeTokenCss(GOOD_CSS), weakAccent).some((p) => p.mode === 'light' && p.token === 'accent sky'));
  const noRing = GOOD_CSS.replace('--ring: oklch(0.50 0.07 205);', '');
  assert.ok(themeTokenProblems(parseThemeTokenCss(noRing), ACCENTS).some((p) => p.token === 'ring' && p.problem === 'missing'));
  const hex = GOOD_CSS.replace('--card: oklch(1 0 0)', '--card: #ffffff');
  assert.ok(themeTokenProblems(parseThemeTokenCss(hex), ACCENTS).some((p) => p.token === 'card' && /oklch/.test(p.problem)));
});
