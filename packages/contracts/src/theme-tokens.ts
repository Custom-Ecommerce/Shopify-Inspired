/*
 * Sprint 11 (S11-B5, EP-35.US04.T01): the Theme Standard's token check. Pure: no DOM, no network.
 *
 * A theme keeps ALL its colours in ONE token file (themes/<slug>/src/styles/tokens.css) as two blocks, `:root { ... }` (light) and `:root.dark { ... }`
 * (dark), in the shape tweakcn exports and imports. This module reads such a file, checks that every required token is in both blocks, and checks the
 * WCAG AA contrast of the pairs a shopper reads: 4.5:1 for text, 3:1 for UI (the ring and a primary button against the page). Accent presets (the colours a
 * seller may choose) are checked the same way in both modes.
 */

/** Every token a theme must define, in light AND dark. */
export const REQUIRED_THEME_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'destructive-foreground',
  'border',
  'input',
  'ring',
  'radius',
  'font-sans',
  'font-heading',
  'shadow-sm',
  'shadow-md',
] as const;

/** Text pairs: [text, surface], at least 4.5:1. */
export const TEXT_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'muted'],
  ['accent-foreground', 'accent'],
  ['destructive-foreground', 'destructive'],
];

/** UI pairs: [element, surface], at least 3:1. */
export const UI_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['ring', 'background'],
  ['primary', 'background'],
];

/** S11-B7: pairs checked only when a theme defines them (colour blocks). */
export const OPTIONAL_TEXT_PAIRS: ReadonlyArray<readonly [string, string]> = [1, 2, 3, 4].map((n) => ['block-' + n + '-foreground', 'block-' + n] as const);

export const AA_TEXT = 4.5;
export const AA_UI = 3;

export type Oklch = readonly [number, number, number];

const OKLCH = /^oklch\(\s*([0-9]*\.?[0-9]+)(%?)\s+([0-9]*\.?[0-9]+)\s+([0-9]*\.?[0-9]+)(?:deg)?\s*(?:\/\s*[0-9.]+%?\s*)?\)$/i;

/** An oklch() colour as [L 0..1, C, H degrees], or null for anything else (a theme's colour tokens must be oklch). */
export function parseOklch(value: string): Oklch | null {
  const match = OKLCH.exec(value.trim());
  if (!match) return null;
  const lightness = Number(match[1]) / (match[2] === '%' ? 100 : 1);
  const chroma = Number(match[3]);
  const hue = Number(match[4]);
  if (!(lightness >= 0 && lightness <= 1) || !(chroma >= 0 && chroma <= 0.5) || !(hue >= 0 && hue <= 360)) return null;
  return [lightness, chroma, hue];
}

/** Linear sRGB (clipped to the gamut) of an oklch colour. */
function linearRgb([l, c, h]: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l1 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m1 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s1 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clip(4.0767416621 * l1 - 3.3077115913 * m1 + 0.2309699292 * s1),
    clip(-1.2684380046 * l1 + 2.6097574011 * m1 - 0.3413193965 * s1),
    clip(-0.0041960863 * l1 - 0.7034186147 * m1 + 1.707614701 * s1),
  ];
}

/** WCAG relative luminance of an oklch colour. */
export function relativeLuminance(colour: Oklch): number {
  const [r, g, b] = linearRgb(colour);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two colours (1 to 21). */
export function contrastRatio(one: Oklch, two: Oklch): number {
  const a = relativeLuminance(one);
  const b = relativeLuminance(two);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export interface ThemeTokenSets {
  light: Record<string, string>;
  dark: Record<string, string>;
}

/** The declarations of one block (`--name: value;`), without the leading dashes. */
function declarations(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[(match[1] as string).toLowerCase()] = (match[2] as string).trim();
  return out;
}

/** The light (`:root`) and dark (`:root.dark` or `.dark`) blocks of a token file. Comments are ignored. */
export function parseThemeTokenCss(css: string): ThemeTokenSets {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const match of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (match[1] as string).trim();
    const body = match[2] as string;
    if (/^(:root|html)$/.test(selector)) Object.assign(light, declarations(body));
    else if (/^(:root\.dark|html\.dark|\.dark)$/.test(selector)) Object.assign(dark, declarations(body));
  }
  return { light, dark };
}

export interface AccentTokenPair {
  primary: string;
  primaryForeground: string;
  blocks?: ReadonlyArray<{ background: string; foreground: string }>;
}

export type ThemeTokenProblem = { mode: 'light' | 'dark'; token: string; problem: string };

/**
 * Every problem of a theme's tokens: a missing token in either mode, a colour token that is not oklch, a text pair under 4.5:1, a UI pair under 3:1, and the
 * same for every accent (its primary under its foreground, and against the page). Empty when the theme meets the standard. `minAccents` is 6 (the standard).
 */
export function themeTokenProblems(sets: ThemeTokenSets, accents: Readonly<Record<string, { light: AccentTokenPair; dark: AccentTokenPair }>>, minAccents = 6): ThemeTokenProblem[] {
  const problems: ThemeTokenProblem[] = [];
  const NON_COLOUR = new Set(['radius', 'font-sans', 'font-heading', 'shadow-sm', 'shadow-md']);
  for (const mode of ['light', 'dark'] as const) {
    const tokens = sets[mode];
    for (const name of REQUIRED_THEME_TOKENS) {
      if (tokens[name] === undefined) problems.push({ mode, token: name, problem: 'missing' });
      else if (!NON_COLOUR.has(name) && parseOklch(tokens[name] as string) === null) problems.push({ mode, token: name, problem: 'not an oklch() colour' });
    }
    const colour = (name: string): Oklch | null => (tokens[name] === undefined ? null : parseOklch(tokens[name] as string));
    for (const [pairs, minimum] of [[TEXT_PAIRS, AA_TEXT], [OPTIONAL_TEXT_PAIRS, AA_TEXT], [UI_PAIRS, AA_UI]] as const) {
      for (const [front, back] of pairs) {
        const a = colour(front);
        const b = colour(back);
        if (a === null || b === null) continue;
        const ratio = contrastRatio(a, b);
        if (ratio < minimum) problems.push({ mode, token: front + ' on ' + back, problem: 'contrast ' + ratio.toFixed(2) + ' is under ' + minimum });
      }
    }
    const page = colour('background');
    // A theme with blocks designs them for every accent too, so no accent shows another accent's blocks.
    const hasBlocks = tokens['block-1'] !== undefined;
    for (const [id, pair] of Object.entries(accents)) {
      const blocks = pair[mode].blocks ?? [];
      if (hasBlocks && blocks.length !== 4) problems.push({ mode, token: 'accent ' + id, problem: 'needs its own 4 blocks, has ' + blocks.length });
      blocks.forEach((block, index) => {
        const back = parseOklch(block.background);
        const front = parseOklch(block.foreground);
        if (back === null || front === null) problems.push({ mode, token: 'accent ' + id + ' block ' + (index + 1), problem: 'not an oklch() colour' });
        else if (contrastRatio(front, back) < AA_TEXT) problems.push({ mode, token: 'accent ' + id + ' block ' + (index + 1), problem: 'text contrast ' + contrastRatio(front, back).toFixed(2) + ' is under ' + AA_TEXT });
      });
      const primary = parseOklch(pair[mode].primary);
      const foreground = parseOklch(pair[mode].primaryForeground);
      if (primary === null || foreground === null) {
        problems.push({ mode, token: 'accent ' + id, problem: 'not an oklch() colour' });
        continue;
      }
      const text = contrastRatio(foreground, primary);
      if (text < AA_TEXT) problems.push({ mode, token: 'accent ' + id, problem: 'text contrast ' + text.toFixed(2) + ' is under ' + AA_TEXT });
      if (page !== null) {
        const ui = contrastRatio(primary, page);
        if (ui < AA_UI) problems.push({ mode, token: 'accent ' + id, problem: 'contrast with the page ' + ui.toFixed(2) + ' is under ' + AA_UI });
      }
    }
  }
  if (Object.keys(accents).length < minAccents) problems.push({ mode: 'light', token: 'accents', problem: 'a theme offers at least ' + minAccents + ' accents, this one ' + Object.keys(accents).length });
  return problems;
}
