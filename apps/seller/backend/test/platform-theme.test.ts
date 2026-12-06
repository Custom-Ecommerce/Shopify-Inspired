import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { PlatformSettingsModel } from '@/lib/services';
import { resetRateLimits } from '@/lib/storefront/rate-limit';

// Sprint 15a: the public read of the platform theme. The model is stubbed; no database.

type Handler = (request: NextRequest) => Promise<Response>;
let GET: Handler;
let stored: unknown;
let settingsFail: boolean;
let restore: () => void;

before(async () => {
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  GET = (await import('../src/app/api/storefront/v1/platform-theme/route')).GET;
});

const chain = (value: () => unknown) => {
  const q: any = { select: () => q, maxTimeMS: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  stored = { theme: 'caffeine' };
  settingsFail = false;
  resetRateLimits();
  const settings = PlatformSettingsModel as any;
  const original = { connect: (mongoose as any).connect, one: settings.findOne };
  (mongoose as any).connect = async () => mongoose;
  settings.findOne = () =>
    chain(() => {
      if (settingsFail) throw new Error('down');
      return { platform: stored };
    });
  restore = () => {
    (mongoose as any).connect = original.connect;
    settings.findOne = original.one;
  };
});

afterEach(() => restore());

const ask = () => GET(new NextRequest('http://seller.test/api/storefront/v1/platform-theme'));

test('answers the saved theme, with a short public cache', async () => {
  const response = await ask();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: { theme: 'caffeine' } });
  assert.match(response.headers.get('cache-control') ?? '', /public, max-age=60/);
});

test('nothing saved, an unknown id or a failing database all answer the default and never an error', async () => {
  for (const value of [undefined, { theme: 'stiletto' }, { theme: 7 }, null]) {
    stored = value;
    const response = await ask();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data: { theme: 'amber-minimal' } });
  }
  settingsFail = true;
  const response = await ask();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: { theme: 'amber-minimal' } });
});

test('only the theme id leaves: no admin id, no date', async () => {
  stored = { theme: 'claude', updatedBy: '65a000000000000000000001', updatedAt: '2026-12-01T00:00:00.000Z' };
  assert.deepEqual(await (await ask()).json(), { data: { theme: 'claude' } });
});
