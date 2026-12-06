// Reads themes/upstream/<id>.css and themes/overrides/<id>.css (and themes/derived.css for the aliases) and returns the tokens that REALLY render,
// per theme and mode, by applying the same cascade the browser does: light block, then (for dark) the dark block on top; overrides after upstream.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PACKAGE_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
export const THEME_IDS = ['amber-minimal', 'caffeine', 'candyland', 'claude'];

/** Every custom property that must exist in every theme and mode (the colour tokens; fonts, radius and shadows come from the upstream file). */
export const REQUIRED_COLOR_TOKENS = [
  'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground',
  'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground',
  'accent', 'accent-foreground', 'destructive', 'destructive-foreground', 'border', 'input', 'ring',
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5',
  'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground', 'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring',
  'success', 'success-foreground', 'warning', 'warning-foreground', 'info', 'info-foreground', 'primary-ink', 'focus-ring',
];
export const REQUIRED_OTHER_TOKENS = ['font-sans', 'font-mono', 'font-serif', 'radius', 'shadow-sm', 'shadow-md', 'shadow-lg'];

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** Parses `selector { --a: b; }` blocks. Returns [{ selector, vars }] in file order. */
export function parseBlocks(css) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(strip(css))) !== null) {
    const vars = {};
    for (const d of m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
    out.push({ selector: m[1].trim().replace(/\s+/g, ' '), vars });
  }
  return out;
}

function readIfThere(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

/** @returns {{ light: Record<string,string>, dark: Record<string,string>, files: {upstream: string, overrides: string} }} */
export function loadTheme(id, root = PACKAGE_ROOT) {
  const upstreamFile = path.join(root, 'themes', 'upstream', id + '.css');
  const overridesFile = path.join(root, 'themes', 'overrides', id + '.css');
  if (!fs.existsSync(upstreamFile)) throw new Error('missing themes/upstream/' + id + '.css');
  const lightSel = `[data-theme="${id}"]`;
  const darkSel = `[data-theme="${id}"].dark`;
  const light = {};
  const darkOnly = {};
  for (const css of [fs.readFileSync(upstreamFile, 'utf8'), readIfThere(overridesFile)]) {
    for (const block of parseBlocks(css)) {
      if (block.selector === lightSel) Object.assign(light, block.vars);
      else if (block.selector === darkSel) Object.assign(darkOnly, block.vars);
      else throw new Error(`${id}: unexpected selector "${block.selector}" (only ${lightSel} and ${darkSel} are allowed)`);
    }
  }
  return { light, dark: { ...light, ...darkOnly }, darkOnly, files: { upstream: upstreamFile, overrides: overridesFile } };
}

/** The aliases derived.css defines (status-*, *-subtle, brand-accent), appended to a token map so the guard can check them too. */
export function withDerived(tokens, root = PACKAGE_ROOT) {
  const derived = {};
  for (const block of parseBlocks(readIfThere(path.join(root, 'themes', 'derived.css')))) Object.assign(derived, block.vars);
  return { ...derived, ...tokens };
}
