import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
// @ts-expect-error plain .mjs files without types
import { offences, run } from '../../../scripts/check-motion.mjs';
import {
  MOTION_CHOICES, MOTION_COOKIE, MOTION_TOKENS, isMotionChoice, motionCookieAssignment, motionCookieRemoval, parseMotionCookie, resolveMotion,
} from '../src/index';

const read = (path: string): string => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('../themes/motion.css');

test('every motion token is in the CSS with the same value', () => {
  const expected: Record<string, string> = {
    '--motion-fast': `${MOTION_TOKENS.duration.fast}ms`,
    '--motion-base': `${MOTION_TOKENS.duration.base}ms`,
    '--motion-slow': `${MOTION_TOKENS.duration.slow}ms`,
    '--motion-ease': MOTION_TOKENS.easing.standard,
    '--motion-ease-enter': MOTION_TOKENS.easing.enter,
    '--motion-ease-exit': MOTION_TOKENS.easing.exit,
    '--motion-sm': `${MOTION_TOKENS.distance.sm}px`,
    '--motion-md': `${MOTION_TOKENS.distance.md}px`,
    '--motion-lg': `${MOTION_TOKENS.distance.lg}px`,
  };
  for (const [name, value] of Object.entries(expected)) assert.ok(css.includes(`${name}: ${value};`), `${name}: ${value}`);
  assert.deepEqual(MOTION_TOKENS.duration, { fast: 120, base: 200, slow: 320 });
});

test('portal and console load the motion rules; so does the marketing site', () => {
  assert.match(read('../themes/portal.css'), /@import "\.\/motion\.css";/);
  assert.match(read('../../../apps/storefront/app/(marketing)/layout.tsx'), /@markaz\/design-tokens\/css\/motion\.css/);
});

test('less motion: the device setting unless "Full", or the choice "Reduced"; a spinner keeps turning', () => {
  const media = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(media, /:root:not\(\[data-motion="full"\]\) \*:not\(\.animate-spin\)/);
  assert.match(media, /:root\[data-motion="reduced"\] \*:not\(\.animate-spin\)/);
  for (const rule of ['animation-duration: 1ms !important', 'animation-iteration-count: 1 !important', 'transition-duration: 1ms !important', 'scroll-behavior: auto !important']) {
    assert.equal(media.split(rule).length - 1, 2, rule);
  }
});

test('who decides: the cookie, else the device', () => {
  assert.equal(resolveMotion({}), 'full');
  assert.equal(resolveMotion({ systemReduced: true }), 'reduced');
  assert.equal(resolveMotion({ cookie: 'full', systemReduced: true }), 'full');
  assert.equal(resolveMotion({ cookie: 'reduced', systemReduced: false }), 'reduced');
  assert.equal(resolveMotion({ cookie: 'nonsense', systemReduced: true }), 'reduced');
});

test('motion cookie: whitelist only', () => {
  assert.deepEqual([...MOTION_CHOICES], ['reduced', 'full']);
  for (const choice of MOTION_CHOICES) assert.equal(parseMotionCookie(choice), choice);
  for (const forged of ['system', 'Full', 'full; Path=/', '', ' reduced', undefined, null]) assert.equal(parseMotionCookie(forged), null, String(forged));
  assert.equal(isMotionChoice(1), false);
  assert.match(motionCookieAssignment('full'), new RegExp(`^${MOTION_COOKIE}=full; Path=/; Max-Age=\\d+; SameSite=Lax$`));
  assert.ok(motionCookieAssignment('reduced', true).endsWith('; Secure'));
  assert.equal(motionCookieRemoval(), 'mz-motion=; Path=/; Max-Age=0; SameSite=Lax');
});

test('the shared keyframes move only transform and opacity', () => {
  const frames = [...css.matchAll(/@keyframes [\w-]+ \{\n([\s\S]*?)\n\}/g)].map((m) => m[1]!);
  assert.ok(frames.length >= 8);
  for (const body of frames) {
    for (const property of [...body.matchAll(/([a-z-]+):/g)].map((m) => m[1]!)) assert.ok(['transform', 'opacity'].includes(property), property);
  }
});

test('the guard finds animations of layout properties and lets the others pass', () => {
  assert.equal(offences('<div className="transition-all" />', false).length, 1);
  assert.equal(offences('<div className="md:transition-[width] data-open:animate-accordion-down" />', false).length, 2);
  assert.equal(offences('<div className="transition-[color,box-shadow,transform] transition-opacity" />', false).length, 0);
  assert.equal(offences('a { transition: opacity 200ms ease, height 1s; }', true).length, 1);
  assert.equal(offences('@keyframes grow { from { width: 0; } to { opacity: 1; } }', true).length, 1);
  assert.equal(offences('/* transition: width */ a { transition: transform 200ms, display 200ms allow-discrete; }', true).length, 0);
});

test('the platform UI has none', () => {
  const { files, failures } = run();
  assert.ok(files > 300, String(files));
  assert.deepEqual(failures, []);
});
