import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PublicPlan } from '../../../../packages/contracts/src/plans';
import { limitText, priceText, toComparisonRows, toPlanCard } from '../../../storefront/lib/plan-view';

// Sprint 15 phase 1: how the marketing pricing page turns the real plans into what it prints. Pure functions, no network.

const free: PublicPlan = { key: 'free', name: 'Free', priceRs: 0, interval: 'month', limits: { stores: 1, products: 10, staffSeats: 0, apiKeys: 0, customDomain: false }, features: ['Up to 10 products'], sortOrder: 1 };
const growth: PublicPlan = { key: 'growth', name: 'Growth', priceRs: 2500, interval: 'month', limits: { stores: 3, products: null, staffSeats: 3, apiKeys: 3, customDomain: true }, features: ['Unlimited products', 'Custom domain support'], sortOrder: 2 };

test('a price of 0 reads Free with no "per month"; any other price is in rupees per month', () => {
  assert.equal(priceText(0), 'Free');
  assert.equal(priceText(2500), 'Rs 2,500');
  assert.deepEqual([toPlanCard(free).perText, toPlanCard(growth).perText], [null, '/ month']);
  assert.deepEqual([toPlanCard(free).isFree, toPlanCard(growth).isFree], [true, false]);
});

test('the card lines are worked out from the real limits, never from the free-text feature lines', () => {
  const typed: PublicPlan = { ...growth, features: ['Priority WhatsApp support', 'Local payment gateways'] };
  assert.deepEqual([...toPlanCard(typed).features], ['Unlimited products', '3 stores', '3 staff seats', '3 API keys', 'Custom domain']);
  assert.deepEqual([...toPlanCard(free).features], ['Up to 10 products', '1 store']);
  assert.equal(toPlanCard(growth).name, 'Growth');
});

test('a limit: null is Unlimited, 0 is the word chosen for none, else the number', () => {
  assert.equal(limitText(null), 'Unlimited');
  assert.equal(limitText(0, 'None'), 'None');
  assert.equal(limitText(0), '0');
  assert.equal(limitText(10), '10');
});

test('the comparison table has one row per limit and one cell per plan, all from the plans', () => {
  const rows = toComparisonRows([free, growth]);
  assert.deepEqual(rows.map((row) => row.label), ['Price per month', 'Stores', 'Products', 'Staff seats', 'API keys', 'Custom domain']);
  const by = (label: string) => rows.find((row) => row.label === label)!.values;
  assert.deepEqual(by('Price per month'), ['Free', 'Rs 2,500']);
  assert.deepEqual(by('Stores'), ['1', '3']);
  assert.deepEqual(by('Products'), ['10', 'Unlimited']);
  assert.deepEqual(by('Staff seats'), ['None', '3']);
  assert.deepEqual(by('API keys'), ['None', '3']);
  assert.deepEqual(by('Custom domain'), ['No', 'Yes']);
});

test('a changed plan changes the table: nothing is held back from the old copy', () => {
  const cheaper = { ...growth, priceRs: 1999, limits: { ...growth.limits, products: 500 } };
  const rows = toComparisonRows([free, cheaper]);
  assert.deepEqual(rows.find((row) => row.label === 'Price per month')!.values, ['Free', 'Rs 1,999']);
  assert.deepEqual(rows.find((row) => row.label === 'Products')!.values, ['10', '500']);
});

test('no plans is no columns', () => {
  assert.ok(toComparisonRows([]).every((row) => row.values.length === 0));
});
