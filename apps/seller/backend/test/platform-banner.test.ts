import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { PlatformSettingsModel, Store } from '@/lib/services';
import { setPlanLoader, type EffectivePlan } from '@/lib/plan';
import { resetRateLimits } from '@/lib/storefront/rate-limit';

// S11-B9c (D-132): the public read of the platform's announcement bar. Models and the plan loader are stubbed; no database.

const FREE_STORE = '65a000000000000000000011';
const PRO_STORE = '65a000000000000000000012';
const PENDING = '65a000000000000000000013';
const SUSPENDED = '65a000000000000000000014';
const OWNER_FREE = '65a0000000000000000000a1';
const OWNER_PRO = '65a0000000000000000000b2';

const stores: Record<string, { status: string; owner: string }> = {
  [FREE_STORE]: { status: 'active', owner: OWNER_FREE },
  [PRO_STORE]: { status: 'active', owner: OWNER_PRO },
  [PENDING]: { status: 'pending', owner: OWNER_FREE },
  [SUSPENDED]: { status: 'suspended', owner: OWNER_FREE },
};

const saved = { textEn: 'Hello', textUr: 'سلام', enabled: true, style: 'promo', scroll: false, audience: { mode: 'all', planKeys: [] }, dismissible: true, version: 2, updatedBy: '65a000000000000000000001', updatedAt: '2026-12-01T00:00:00.000Z' };

type Handler = (request: NextRequest, context: { params: Promise<{ id: string }> }) => Promise<Response>;

let GET: Handler;
let banner: unknown;
let settingsFail: boolean;
let restore: () => void;

before(async () => {
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  GET = (await import('../src/app/api/storefront/v1/stores/[id]/platform-banner/route')).GET;
});

const chain = (value: () => unknown) => {
  const q: any = { select: () => q, maxTimeMS: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  banner = saved;
  settingsFail = false;
  resetRateLimits();
  const settings = PlatformSettingsModel as any;
  const store = Store as any;
  const original = { connect: (mongoose as any).connect, one: settings.findOne, byId: store.findById };
  (mongoose as any).connect = async () => mongoose;
  settings.findOne = () =>
    chain(() => {
      if (settingsFail) throw new Error('down');
      return { storefrontBanner: banner };
    });
  store.findById = (id: string) => chain(() => (stores[id] ? { _id: id, ...stores[id] } : null));
  setPlanLoader(async (ownerId) => ({ key: ownerId === OWNER_PRO ? 'pro' : 'free' }) as EffectivePlan);
  restore = () => {
    (mongoose as any).connect = original.connect;
    settings.findOne = original.one;
    store.findById = original.byId;
    setPlanLoader(null);
  };
});

afterEach(() => restore());

const ask = (id: string) => GET(new NextRequest('http://seller.test/api/storefront/v1/stores/' + id + '/platform-banner'), { params: Promise.resolve({ id }) });
const dataOf = async (id: string) => (await (await ask(id)).json()).data;

test('a live banner: only the fields to draw, cached for a minute', async () => {
  const response = await ask(FREE_STORE);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=60');
  assert.deepEqual(await response.json(), {
    data: { textEn: 'Hello', textUr: 'سلام', linkUrl: null, buttonEn: null, buttonUr: null, style: 'promo', scroll: false, dismissible: true, version: 2 },
  });
});

test('switched off, before the start, after the end, never saved: nothing', async () => {
  for (const value of [undefined, { ...saved, enabled: false }, { ...saved, startsAt: '2999-01-01T00:00:00.000Z' }, { ...saved, endsAt: '2000-01-01T00:00:00.000Z' }, { ...saved, textEn: '' }]) {
    banner = value;
    assert.equal(await dataOf(FREE_STORE), null, JSON.stringify(value));
  }
});

test('the audience follows the owner\'s effective plan, and a plan that cannot be read shows nothing', async () => {
  banner = { ...saved, audience: { mode: 'plans', planKeys: ['pro'] } };
  assert.equal(await dataOf(FREE_STORE), null);
  assert.equal((await dataOf(PRO_STORE)).textEn, 'Hello');
  setPlanLoader(async () => {
    throw new Error('no plans');
  });
  assert.equal(await dataOf(PRO_STORE), null);
});

test('any failure to read the settings is no banner, not an error', async () => {
  settingsFail = true;
  const response = await ask(FREE_STORE);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: null });
});

test('only a store that is serving answers: unknown 404, suspended or pending without a preview 403', async () => {
  assert.equal((await ask('nonsense')).status, 404);
  assert.equal((await ask('65a0000000000000000000ff')).status, 404);
  assert.equal((await ask(SUSPENDED)).status, 403);
  assert.equal((await ask(PENDING)).status, 403);
});
