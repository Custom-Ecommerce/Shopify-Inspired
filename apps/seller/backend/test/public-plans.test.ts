import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { SubscriptionPlanModel } from '@/lib/services';
import { resetRateLimits } from '@/lib/storefront/rate-limit';
import { publicPlanListSchema } from '../../../../packages/contracts/src/plans';

// Sprint 15 phase 1: GET /api/storefront/v1/plans, the marketing site's read of the real plans (no session). The model is stubbed; no database.

type Handler = (request: NextRequest) => Promise<Response>;
const PlanModel = SubscriptionPlanModel as any;
let GET: Handler;
let rows: Array<Record<string, any>>;
let connectFails: boolean;
let restore: () => void;

const free = {
  _id: 'a1',
  key: 'free',
  name: 'Free',
  priceRs: 0,
  interval: 'month',
  limits: { stores: 1, products: 10, staffSeats: 0, apiKeys: 0, customDomain: false },
  features: ['Up to 10 products'],
  isActive: true,
  sortOrder: 1,
  stripePriceId: 'price_secret_1',
  revision: 7,
  archivedAt: null,
  tier: 'basic',
};
const growth = { ...free, _id: 'a2', key: 'growth', name: 'Growth', priceRs: 2500, limits: { stores: 3, products: null, staffSeats: 3, apiKeys: 3, customDomain: true }, sortOrder: 2 };

before(async () => {
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  GET = (await import('../src/app/api/storefront/v1/plans/route')).GET;
});

beforeEach(() => {
  rows = [{ ...growth }, { ...free }];
  connectFails = false;
  resetRateLimits();
  // connectSellerDb keeps its connection promise for the process: forget it, so each test connects (or fails to) by its own stub.
  const mongoCache = (globalThis as { __sellerMongo?: { promise: unknown } }).__sellerMongo;
  if (mongoCache) mongoCache.promise = null;
  const saved = { connect: (mongoose as any).connect, find: PlanModel.find };
  (mongoose as any).connect = async () => {
    if (connectFails) throw new Error('down');
    return mongoose;
  };
  PlanModel.find = () => {
    const q: any = {
      select: () => q,
      sort: () => q,
      lean: async () => rows.filter((r) => r.isActive !== false && typeof r.key === 'string').sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((r) => ({ ...r })),
    };
    return q;
  };
  restore = () => {
    (mongoose as any).connect = saved.connect;
    PlanModel.find = saved.find;
  };
});

afterEach(() => restore());

const ask = () => GET(new NextRequest('http://seller.test/api/storefront/v1/plans'));

test('answers the active plans in sort order, with a short public cache and no session', async () => {
  const response = await ask();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') ?? '', /public, max-age=60/);
  const body = await response.json();
  const parsed = publicPlanListSchema.parse(body.data);
  assert.deepEqual(parsed.plans.map((p) => p.key), ['free', 'growth']);
  assert.equal(parsed.plans[1]!.priceRs, 2500);
  assert.equal(parsed.plans[1]!.limits.products, null);
});

test('only the public fields leave: no Stripe id, no revision, no archive data, no old tier', async () => {
  const text = JSON.stringify(await (await ask()).json());
  for (const secret of ['price_secret_1', 'stripePriceId', 'revision', 'archivedAt', 'tier', '_id']) assert.ok(!text.includes(secret), secret);
});

test('an archived plan is not listed', async () => {
  rows = [{ ...growth, isActive: false }, { ...free }];
  const body = await (await ask()).json();
  assert.deepEqual(body.data.plans.map((p: { key: string }) => p.key), ['free']);
});

test('no plans at all is an empty list, not an error', async () => {
  rows = [];
  const response = await ask();
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data.plans, []);
});

test('an unreachable database is a 503 the page can show honestly', async () => {
  connectFails = true;
  const response = await ask();
  assert.equal(response.status, 503);
});
