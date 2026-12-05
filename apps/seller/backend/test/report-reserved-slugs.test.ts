import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RESERVED_LABEL_ENTRIES, RESERVED_SUBDOMAINS } from '@markaz/platform-kit/reservation';
// @ts-expect-error plain .mjs script module without types; tests are not type-checked (tsconfig excludes test)
import * as planNs from '../../../../scripts/lib/report-reserved-slugs-plan.mjs';

// S11-B9a: the planning of scripts/report-reserved-slugs.mjs. The script itself is never run by a test (it needs a database). No database.

type Row = Record<string, unknown>;
type Summary = { list: Array<{ slug: string; status: string; demo: boolean; category: string }>; affected: number; demoStores: number };
const plan = ((planNs as { default?: unknown }).default ?? planNs) as {
  targetDecision: (name: string, flags: { iKnowThisIsReal: boolean }) => { ok: boolean; reason: string };
  filterFor: (labels: readonly string[]) => Row;
  PROJECTION: Row;
  summarise: (rows: Row[], categoryOf: (slug: string) => string | undefined) => Summary;
  reportLines: (summary: Summary) => string[];
};
const categories = new Map(RESERVED_LABEL_ENTRIES.map((entry) => [entry.label, entry.category]));
const categoryOf = (slug: string): string | undefined => categories.get(slug);

test('only a throwaway database is read without the explicit flag', () => {
  assert.equal(plan.targetDecision('markaz-throwaway-7', { iKnowThisIsReal: false }).ok, true);
  assert.equal(plan.targetDecision('markaz', { iKnowThisIsReal: false }).ok, false);
  assert.equal(plan.targetDecision('', { iKnowThisIsReal: false }).ok, false);
  assert.equal(plan.targetDecision('markaz', { iKnowThisIsReal: true }).ok, true);
});

test('it asks for the reserved slugs, theme names included, and reads nothing private', () => {
  const filter = plan.filterFor(RESERVED_SUBDOMAINS) as { slug: { $in: string[] } };
  for (const slug of ['noor', 'milli', 'rang', 'stiletto', 'shop', 'admin']) assert.ok(filter.slug.$in.includes(slug), slug);
  assert.deepEqual(Object.keys(plan.PROJECTION).sort(), ['isThemeDemo', 'slug', 'status']);
});

test('the report lists each store once, counts theme demos apart and says nothing is changed', () => {
  const summary = plan.summarise(
    [
      { slug: 'shop', status: 'active' },
      { slug: 'noor', status: 'pending' },
      { slug: 'milli', status: 'active', isThemeDemo: true },
      { slug: 'zara-lawn', status: 'active' },
    ],
    categoryOf,
  );
  assert.deepEqual(summary.list.map((row) => row.slug), ['milli', 'noor', 'shop']);
  assert.equal(summary.affected, 2);
  assert.equal(summary.demoStores, 1);
  const text = plan.reportLines(summary).join('\n');
  assert.match(text, /nothing is written, nothing is renamed/);
  assert.match(text, /noor {2}status pending {2}reserved as theme/);
  assert.equal(text.includes('zara-lawn'), false);
  assert.equal(plan.reportLines(plan.summarise([], categoryOf)).length, 2);
});

test('the script has no way to write', () => {
  const source = readFileSync(join(process.cwd(), '..', '..', '..', 'scripts', 'report-reserved-slugs.mjs'), 'utf8');
  assert.equal(/updateOne|updateMany|bulkWrite|insertOne|insertMany|deleteOne|deleteMany|replaceOne|findOneAndUpdate|--apply'/.test(source), false);
});
