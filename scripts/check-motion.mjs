// Sprint 15 phase 5: the motion guard of the platform UI (marketing site, seller portal, admin console). Only transform and opacity (and quiet colour changes) may
// move: a transition or keyframe on a layout property makes the page reflow on every frame. It fails on:
//   - Tailwind: `transition-all`; `transition-[...]` naming a layout property; the height animations `animate-accordion-*` / `animate-collapsible-*`
//   - CSS: `transition` / `transition-property` with `all` or a layout property; a layout property inside @keyframes
// Seller stores (themes/*, the storefront's store pages and shared ui) are not part of it.
//   node scripts/check-motion.mjs      exits 1 and lists every offender
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ROOTS = [
  'apps/seller/frontend/app',
  'apps/seller/frontend/components',
  'apps/admin/frontend/app',
  'apps/admin/frontend/components',
  'apps/storefront/app/(marketing)',
  'apps/storefront/components/marketing',
  'apps/storefront/components/shared',
  'packages/design-tokens/themes',
];

const LAYOUT = /^(?:all|width|height|(?:min|max)-(?:width|height|inline-size|block-size)|inline-size|block-size|top|left|right|bottom|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|gap|flex(?:-basis|-grow|-shrink)?|grid-template(?:-rows|-columns)?|font-size|line-height|letter-spacing|border-width)$/;

/** The layout properties named in a comma list such as "opacity 200ms ease, width 1s" or "color,height". */
function layoutIn(list) {
  return list
    .split(',')
    .map((part) => part.trim().split(/[\s_]+/)[0])
    .filter((property) => LAYOUT.test(property));
}

function keyframeBodies(css) {
  const out = [];
  const start = /@keyframes\s+([\w-]+)\s*\{/g;
  for (let match = start.exec(css); match !== null; match = start.exec(css)) {
    let depth = 1;
    let at = start.lastIndex;
    while (at < css.length && depth > 0) {
      if (css[at] === '{') depth += 1;
      if (css[at] === '}') depth -= 1;
      at += 1;
    }
    out.push({ name: match[1], body: css.slice(start.lastIndex, at - 1), index: match.index });
  }
  return out;
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/** Every offence in one file's text, as "<line>: <why>". `css` says which rules apply. */
export function offences(text, css) {
  const found = [];
  if (!css) {
    for (const match of text.matchAll(/(?<![\w-])(transition-all|animate-(?:accordion|collapsible)-(?:down|up))(?![\w-])/g)) {
      found.push(`${lineOf(text, match.index)}: ${match[1]}`);
    }
    for (const match of text.matchAll(/(?<![\w-])transition-\[([^\]]*)\]/g)) {
      const bad = layoutIn(match[1]);
      if (bad.length > 0) found.push(`${lineOf(text, match.index)}: transition on ${bad.join(', ')}`);
    }
    return found;
  }
  const source = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  for (const match of source.matchAll(/(?<![\w-])transition(?:-property)?\s*:\s*([^;}]+)/g)) {
    const bad = layoutIn(match[1]);
    if (bad.length > 0) found.push(`${lineOf(source, match.index)}: transition on ${bad.join(', ')}`);
  }
  for (const frame of keyframeBodies(source)) {
    const bad = [...frame.body.matchAll(/(?<![\w-])([a-z-]+)\s*:/g)].map((m) => m[1]).filter((property) => LAYOUT.test(property));
    if (bad.length > 0) found.push(`${lineOf(source, frame.index)}: @keyframes ${frame.name} moves ${[...new Set(bad)].join(', ')}`);
  }
  return found;
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

export function run() {
  const files = ROOTS.flatMap((root) => walk(path.join(repo, root)));
  const failures = [];
  for (const file of files) {
    for (const offence of offences(fs.readFileSync(file, 'utf8'), file.endsWith('.css'))) failures.push(`${path.relative(repo, file).split(path.sep).join('/')}:${offence}`);
  }
  return { files: files.length, failures };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { files, failures } = run();
  if (failures.length > 0) {
    console.error(failures.join('\n'));
    console.error(`check:motion FAILED: ${failures.length} animation(s) of a layout property`);
    process.exit(1);
  }
  console.log(`check:motion OK: ${files} files, nothing animates a layout property`);
}
