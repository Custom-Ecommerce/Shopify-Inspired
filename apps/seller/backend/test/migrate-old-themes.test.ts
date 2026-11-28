import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveThemeConfig, THEME_CONFIG_DEFAULTS } from '../../../../packages/contracts/src/theme-config';
import * as themesNs from '@markaz/platform-kit/themes';
import { unwrapCjs } from '../src/lib/cjs';
// @ts-expect-error plain .mjs script module without types; tests are not type-checked (tsconfig excludes test)
import * as planNs from '../../../../scripts/lib/migrate-old-themes-plan.mjs';

// Sprint 11 S11-B1 (D-127): the planning of scripts/migrate-old-themes.mjs. The script itself is never run by a test (it needs a database);
// everything it decides is in this pure module. The theme config rule is the contracts one, passed in. No database.

type Row = Record<string, unknown>;
const plan = ((planNs as { default?: unknown }).default ?? planNs) as {
  REMOVED_THEME_SLUGS: readonly string[];
  TARGET_THEME_SLUG: string;
  BATCH_SIZE: number;
  PENDING_FILTER: Record<string, unknown>;
  PROJECTION: Record<string, unknown>;
  targetDecision: (name: string, flags: { apply: boolean; iKnowThisIsReal: boolean }) => { ok: boolean; reason: string };
  planThemeMoves: (rows: Row[], resolve: (stored: unknown) => Record<string, unknown>) => { updates: Array<{ id: unknown; from: string; themeConfig?: Row }>; counts: Record<string, number> };
  bulkOperations: (updates: Array<{ id: unknown; from: string; themeConfig?: Row }>) => Array<{ updateOne: { filter: Row; update: { $set: Row } } }>;
  addCounts: (total: Record<string, number>, part: Record<string, number>) => Record<string, number>;
};
const themes: typeof themesNs = unwrapCjs(themesNs);
const resolve = resolveThemeConfig as unknown as (stored: unknown) => Record<string, unknown>;
const [FIRST, SECOND, THIRD] = plan.REMOVED_THEME_SLUGS as [string, string, string];

test('the removed slugs are three, none of them is in the theme manifest any more, and the target is the fallback theme', () => {
  assert.equal(plan.REMOVED_THEME_SLUGS.length, 3);
  for (const slug of plan.REMOVED_THEME_SLUGS) {
    assert.equal(themes.isThemeSlug(slug), false, slug);
    assert.equal(themes.resolveRenderTheme(slug).slug, themes.DEFAULT_THEME_SLUG, slug + ' already renders the fallback without the script');
  }
  assert.equal(plan.TARGET_THEME_SLUG, themes.DEFAULT_THEME_SLUG);
  assert.ok(themes.isSellerThemeSlug(plan.TARGET_THEME_SLUG));
});

test('the target guard: a database with "throwaway" in its name is allowed, any other needs --i-know-this-is-real, even for the dry run', () => {
  for (const apply of [false, true]) {
    assert.deepEqual(plan.targetDecision('markaz-throwaway-1', { apply, iKnowThisIsReal: false }), { ok: true, reason: 'safe-name' });
    for (const name of ['markaz', 'markaz-prod', 'markaz-test', '', undefined as unknown as string]) {
      assert.equal(plan.targetDecision(name, { apply, iKnowThisIsReal: false }).ok, false, String(name));
      assert.equal(plan.targetDecision(name, { apply, iKnowThisIsReal: true }).ok, true, String(name));
    }
  }
});

test('the filter finds only stores on a removed theme, and the projection reads only the theme fields', () => {
  assert.deepEqual(plan.PENDING_FILTER, { 'storefront.activeTheme': { $in: [...plan.REMOVED_THEME_SLUGS] } });
  assert.deepEqual(Object.keys(plan.PROJECTION).sort(), ['isThemeDemo', 'storefront.activeTheme', 'storefront.themeConfig']);
  assert.ok(plan.BATCH_SIZE > 0);
});

test('a store on each removed theme moves to Stiletto; a store on Stiletto, with no theme or an unrelated one, is left alone', () => {
  const rows: Row[] = [
    { _id: 'a', storefront: { activeTheme: FIRST } },
    { _id: 'b', storefront: { activeTheme: SECOND } },
    { _id: 'c', storefront: { activeTheme: THIRD }, isThemeDemo: true },
    { _id: 'd', storefront: { activeTheme: 'stiletto' } },
    { _id: 'e', storefront: {} },
    { _id: 'f' },
    { _id: 'g', storefront: { activeTheme: 'farooq' } },
  ];
  const { updates, counts } = plan.planThemeMoves(rows, resolve);
  assert.deepEqual(updates.map((u) => [u.id, u.from]), [['a', FIRST], ['b', SECOND], ['c', THIRD]]);
  assert.equal(counts.toMove, 3);
  assert.equal(counts.notRemoved, 4);
  assert.equal(counts.demoStores, 1);
  assert.equal(counts.noConfig, 3);
  for (const slug of plan.REMOVED_THEME_SLUGS) assert.equal(counts['from_' + slug], 1, slug);
});

test('the theme config is kept where each value still fits, every other value is reset to the Stiletto default, and an unknown key is dropped', () => {
  const good = { primaryColor: '#123456', heroTitle: 'Eid sale', showBlog: false };
  const bad = { primaryColor: 'url(https://evil.test)', fontFamily: 'Comic Sans', heroTitle: '<b>x</b>', heroCtaLink: 'javascript:alert(1)', oldThemeOnly: 'x', showReviews: false };
  const { updates, counts } = plan.planThemeMoves(
    [
      { _id: 'keep', storefront: { activeTheme: FIRST, themeConfig: good } },
      { _id: 'clean', storefront: { activeTheme: SECOND, themeConfig: bad } },
    ],
    resolve,
  );
  const kept = updates[0]!.themeConfig!;
  assert.equal(kept.primaryColor, '#123456');
  assert.equal(kept.heroTitle, 'Eid sale');
  assert.equal(kept.showBlog, false);
  assert.equal(kept.accentColor, THEME_CONFIG_DEFAULTS.accentColor, 'a value never stored gets the default');
  const cleaned = updates[1]!.themeConfig!;
  assert.equal(cleaned.primaryColor, THEME_CONFIG_DEFAULTS.primaryColor);
  assert.equal(cleaned.fontFamily, THEME_CONFIG_DEFAULTS.fontFamily);
  assert.equal(cleaned.heroTitle, null);
  assert.equal(cleaned.heroCtaLink, null);
  assert.equal(cleaned.showReviews, false, 'a value that fits is kept even next to bad ones');
  assert.equal('oldThemeOnly' in cleaned, false);
  assert.deepEqual([counts.configKept, counts.configCleaned], [1, 1]);
});

test('each write sets only the theme (and the validated config when there was one), and is conditional on the removed slug it was read with', () => {
  const { updates } = plan.planThemeMoves(
    [
      { _id: 'a', storefront: { activeTheme: FIRST } },
      { _id: 'b', storefront: { activeTheme: SECOND, themeConfig: { primaryColor: '#abc' } } },
    ],
    resolve,
  );
  const ops = plan.bulkOperations(updates);
  assert.deepEqual(ops[0], { updateOne: { filter: { _id: 'a', 'storefront.activeTheme': FIRST }, update: { $set: { 'storefront.activeTheme': 'stiletto' } } } });
  assert.deepEqual(Object.keys(ops[1]!.updateOne.update.$set).sort(), ['storefront.activeTheme', 'storefront.themeConfig']);
  assert.equal((ops[1]!.updateOne.update.$set['storefront.themeConfig'] as Row).primaryColor, '#aabbcc');
  for (const op of ops) {
    assert.equal('updatedAt' in op.updateOne.update.$set, false, 'updatedAt is never touched');
    assert.equal('$unset' in op.updateOne.update, false, 'nothing is removed from the store');
  }
});

test('idempotent: a second run over the moved stores plans nothing', () => {
  const rows: Row[] = [{ _id: 'a', storefront: { activeTheme: FIRST, themeConfig: { heroTitle: 'Hi' } } }];
  const first = plan.planThemeMoves(rows, resolve);
  const after = rows.map((row, index) => ({ ...row, storefront: { activeTheme: plan.TARGET_THEME_SLUG, themeConfig: first.updates[index]!.themeConfig } }));
  const second = plan.planThemeMoves(after, resolve);
  assert.deepEqual(second.updates, []);
  assert.equal(second.counts.toMove, 0);
  assert.equal(second.counts.notRemoved, 1);
});

test('addCounts sums the counts of several batches', () => {
  const total: Record<string, number> = {};
  plan.addCounts(total, { toMove: 2, seen: 3 });
  plan.addCounts(total, { toMove: 1, seen: 1 });
  assert.deepEqual(total, { toMove: 3, seen: 4 });
});
