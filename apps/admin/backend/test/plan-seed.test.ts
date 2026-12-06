import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SubscriptionPlanModel } from '@/lib/workspace';
import { createPlanRequestSchema } from '../../../../packages/contracts/src/plans';
import * as planNs from '../../../../scripts/lib/bootstrap-admin-plan.mjs';

// Sprint 6 EP-14.US01.T05 (D-118): the Free and Growth seed. Pure planning: no database.

type Seed = { key: string; name: string; priceRs: number; interval: string; limits: Record<string, unknown>; features: string[]; sortOrder: number };
type Created = Seed & { isActive: boolean; archivedAt: null; revision: number };
const plan = ((planNs as { default?: unknown }).default ?? planNs) as {
  PLAN_SEEDS: readonly Seed[];
  planBootstrap: (existing: Record<string, unknown>) => { createPlans: Created[]; counts: Record<string, number> };
};

const empty = { settingsDocs: [{ _id: 's' }], sellerUsers: [], stores: [], sellerMirrors: [] };
const seed = (key: string): Seed => plan.PLAN_SEEDS.find((candidate) => candidate.key === key)!;

test('the seed is the Free plan and the Growth plan of D-118', () => {
  assert.deepEqual(plan.PLAN_SEEDS.map((p) => p.key), ['free', 'growth']);
  assert.deepEqual(seed('free').limits, { stores: 1, products: 10, staffSeats: 0, apiKeys: 0, customDomain: false });
  assert.equal(seed('free').priceRs, 0);
  assert.deepEqual(seed('growth').limits, { stores: 3, products: null, staffSeats: 3, apiKeys: 3, customDomain: true });
  assert.equal(seed('growth').priceRs, 2500);
  for (const p of plan.PLAN_SEEDS) {
    assert.equal(p.interval, 'month');
    assert.equal(Number.isInteger(p.priceRs), true, 'whole rupees');
  }
});

test('the seeded plans pass the create contract and the plan model, so what is stored can be read and edited', () => {
  for (const p of plan.PLAN_SEEDS) {
    assert.equal(createPlanRequestSchema.safeParse({ key: p.key, name: p.name, priceRs: p.priceRs, limits: p.limits, features: p.features, sortOrder: p.sortOrder, reason: 'Seed' }).success, true, p.key);
    assert.equal(new SubscriptionPlanModel({ ...p, limits: { ...p.limits }, features: [...p.features] }).validateSync(), undefined, p.key);
  }
});

test('an empty database gets both plans, active, at revision 0, not archived; the seed itself is never changed by the plan', () => {
  const result = plan.planBootstrap({ ...empty, planDocs: [] });
  assert.deepEqual(result.createPlans.map((p) => p.key), ['free', 'growth']);
  for (const row of result.createPlans) assert.deepEqual([row.isActive, row.revision, row.archivedAt], [true, 0, null]);
  assert.deepEqual([result.counts.plansPresent, result.counts.plansToCreate], [0, 2]);
  result.createPlans[0]!.limits.stores = 99;
  assert.equal(seed('free').limits.stores, 1, 'a created row is a copy');
  assert.equal(plan.planBootstrap(empty).createPlans.length, 2, 'no plan list at all counts as none');
});

test('a plan that exists is never created again or overwritten, edited or archived, and only the missing one is created', () => {
  const both = plan.planBootstrap({ ...empty, planDocs: [{ key: 'free', priceRs: 100 }, { key: 'growth', isActive: false }] });
  assert.deepEqual(both.createPlans, []);
  assert.deepEqual([both.counts.plansPresent, both.counts.plansToCreate], [2, 0]);
  const one = plan.planBootstrap({ ...empty, planDocs: [{ key: 'free' }] });
  assert.deepEqual(one.createPlans.map((p) => p.key), ['growth']);
});

test('the seed is idempotent: after creating what is missing, a second plan finds nothing to create', () => {
  const first = plan.planBootstrap({ ...empty, planDocs: [] });
  const second = plan.planBootstrap({ ...empty, planDocs: first.createPlans.map((p) => ({ key: p.key })) });
  assert.deepEqual(second.createPlans, []);
});

test('old plans without a key (name, price id, tier) do not count as Free or Growth', () => {
  const result = plan.planBootstrap({ ...empty, planDocs: [{ name: 'Free', tier: 'basic' }, { key: null }, { key: '' }] });
  assert.deepEqual(result.createPlans.map((p) => p.key), ['free', 'growth']);
});

test('the key is matched exactly: a plan called FREE or free-2 is not Free', () => {
  const result = plan.planBootstrap({ ...empty, planDocs: [{ key: 'FREE' }, { key: 'free-2' }] });
  assert.deepEqual(result.createPlans.map((p) => p.key), ['free', 'growth']);
});

// ---------------------------------------------------------------------------------------------------- the plan rows are the only copy
// Sprint 15 phase 1: the marketing pricing page reads the stored plans live, so the old drift tests against a typed copy of the plans are gone. What stays is what the
// seed itself must state truthfully.

test('themes (S11-B1, owner decision 2026-11-28): every seeded plan lists all themes, none promises premium or standard themes, and no limit gates them', () => {
  for (const key of ['free', 'growth']) {
    const text = seed(key).features.join(' | ').toLowerCase();
    assert.equal(/all themes/.test(text), true, key + ' all themes');
    assert.equal(/premium themes|standard themes/.test(text), false, key + ' no theme tiers');
    assert.equal('premiumThemes' in seed(key).limits, false, key + ' has no premiumThemes limit');
  }
});

test('the feature lines match the limits: the product limit and the custom domain', () => {
  for (const key of ['free', 'growth']) {
    const seeded = seed(key);
    const text = seeded.features.join(' | ').toLowerCase();
    const upTo = /up to (\d+) products/.exec(text);
    if (upTo) assert.equal(seeded.limits.products, Number(upTo[1]), key + ' product limit');
    else assert.equal(/unlimited products/.test(text) ? null : 'unknown', seeded.limits.products, key + ' product limit (unlimited is null)');
    assert.equal(/custom domain/.test(text), seeded.limits.customDomain, key + ' custom domain');
  }
});

test('no seeded feature line claims a payment gateway, a wallet or a courier the product does not have', () => {
  for (const p of plan.PLAN_SEEDS) for (const line of p.features) assert.equal(/gateway|jazzcash|easypaisa|courier booking|tcs|leopards|trax/i.test(line), false, p.key + ': ' + line);
});

test('the stores, staff seats and API keys limits are the D-118 values', () => {
  const free = seed('free').limits;
  const growth = seed('growth').limits;
  assert.deepEqual([free.stores, free.staffSeats, free.apiKeys], [1, 0, 0]);
  assert.deepEqual([growth.stores, growth.staffSeats, growth.apiKeys], [3, 3, 3]);
});
