import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { SiteContent } from '@/lib/services';
import { resetRateLimits } from '@/lib/storefront/rate-limit';
import { buildSeedSections } from '../../../../packages/contracts/src/site-content-seed';
import { mintSitePreviewToken, SITE_PREVIEW_HEADER } from '../../../../packages/platform-kit/src/site-preview';

// Sprint 15 phase 3: the public read of the marketing site's content (published only, public fields only, cached, 304) and the signed draft preview. The model is stubbed; no database.

type Handler = (request: NextRequest) => Promise<Response>;
let GET: Handler;
let PREVIEW: Handler;
let rows: Array<Record<string, unknown>>;
let selects: string[];
let filters: unknown[];
let fail: boolean;
let restore: () => void;
const SECRET = 'site-preview-secret-for-unit-tests-only';
const seed = buildSeedSections({ themeSlugs: ['stiletto', 'noor'] }) as Record<string, unknown>;
const PUBLISHED_AT = new Date('2026-12-06T08:00:00.000Z');

before(async () => {
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  GET = (await import('../src/app/api/storefront/v1/site-content/route')).GET;
  PREVIEW = (await import('../src/app/api/storefront/v1/site-content/preview/route')).GET;
});

beforeEach(() => {
  rows = [];
  selects = [];
  filters = [];
  fail = false;
  resetRateLimits();
  process.env.SITE_CONTENT_PREVIEW_SECRET = SECRET;
  const model = SiteContent as any;
  const original = { connect: (mongoose as any).connect, find: model.find };
  (mongoose as any).connect = async () => mongoose;
  model.find = (filter: Record<string, any>) => {
    filters.push(filter);
    const q: any = {
      select: (fields: string) => {
        selects.push(fields);
        return q;
      },
      maxTimeMS: () => q,
      lean: async () => {
        if (fail) throw new Error('down');
        // The stub applies what the route asks of the database: the key list and (for the public read) a published copy.
        return rows
          .filter((row) => (filter.key?.$in ?? []).includes(row.key))
          .filter((row) => !('published' in filter) || (row.published !== null && row.published !== undefined))
          .map((row) => ({ ...row }));
      },
    };
    return q;
  };
  restore = () => {
    (mongoose as any).connect = original.connect;
    model.find = original.find;
    delete process.env.SITE_CONTENT_PREVIEW_SECRET;
  };
});

afterEach(() => restore());

const get = (headers: Record<string, string> = {}) => GET(new NextRequest('http://localhost/api/storefront/v1/site-content', { headers: { 'x-forwarded-for': '203.0.113.9', ...headers } }));
const preview = (headers: Record<string, string> = {}) => PREVIEW(new NextRequest('http://localhost/api/storefront/v1/site-content/preview', { headers: { 'x-forwarded-for': '203.0.113.9', ...headers } }));
const section = (key: string, over: Record<string, unknown> = {}) => ({ key, published: seed[key], draft: null, publishedAt: PUBLISHED_AT, revision: 4, updatedBy: 'admin-secret-id', publishedBy: 'admin-secret-id', ...over });

test('GET site-content: only published sections come back, with the time, and nothing that belongs to the editor', async () => {
  rows = [section('hero'), section('faq', { published: null, draft: seed.faq }), section('about', { published: null, draft: null })];
  const res = await get();
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control') ?? '', /public, max-age=60/);
  const text = await res.text();
  const body = JSON.parse(text);
  assert.deepEqual(Object.keys(body.data.sections), ['hero']);
  assert.deepEqual(body.data.sections.hero, JSON.parse(JSON.stringify(seed.hero)));
  assert.equal(body.data.publishedAt.hero, '2026-12-06T08:00:00.000Z');
  assert.ok(!text.includes('admin-secret-id') && !/revision|updatedBy|publishedBy|"draft"/.test(text), 'no editor field leaves');
});

test('GET site-content: the database is asked for the published copy only, never the draft', async () => {
  rows = [section('hero')];
  await get();
  assert.deepEqual(selects, ['key published publishedAt']);
  assert.ok(!selects[0]!.includes('draft'));
  assert.deepEqual((filters[0] as any).published, { $ne: null });
});

test('GET site-content: a stored section that does not match its contract is left out, the rest is served', async () => {
  rows = [section('hero'), section('faq', { published: { items: 'broken' } }), section('footer', { published: { groups: [], extra: true } })];
  const body = await (await get()).json();
  assert.deepEqual(Object.keys(body.data.sections), ['hero']);
});

test('GET site-content: nothing published is an empty answer, not an error', async () => {
  const res = await get();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { data: { sections: {}, publishedAt: {} } });
});

test('GET site-content: an ETag answers a repeat request 304, and changes when a section is published again', async () => {
  rows = [section('hero')];
  const first = await get();
  const etag = first.headers.get('etag')!;
  assert.match(etag, /^W\/"[0-9a-f]{24}"$/);
  const again = await get({ 'if-none-match': etag });
  assert.equal(again.status, 304);
  assert.equal(await again.text(), '');
  assert.equal(again.headers.get('etag'), etag);
  assert.equal((await get({ 'if-none-match': 'W/"other"' })).status, 200);
  rows = [section('hero', { published: { ...(seed.hero as object), headline: { en: 'A changed headline', ur: '' } } })];
  const changed = await get({ 'if-none-match': etag });
  assert.equal(changed.status, 200);
  assert.notEqual(changed.headers.get('etag'), etag);
});

test('GET site-content: a database that fails is 503 (the marketing site then keeps its last good copy), never a half answer', async () => {
  fail = true;
  const res = await get();
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal((await res.json()).error.code, 'STOREFRONT_UNAVAILABLE');
});

test('GET site-content is rate limited', async () => {
  let last = 200;
  for (let i = 0; i < 301; i++) last = (await get()).status;
  assert.equal(last, 429);
});

// ----------------------------------------------------------------------------------------------------------------- preview

test('GET site-content/preview: no token, a bad token, an expired token and a missing server secret are all 404', async () => {
  rows = [section('hero', { draft: { ...(seed.hero as object), headline: { en: 'Draft headline', ur: '' } } })];
  assert.equal((await preview()).status, 404);
  assert.equal((await preview({ [SITE_PREVIEW_HEADER]: 'junk' })).status, 404);
  assert.equal((await preview({ [SITE_PREVIEW_HEADER]: mintSitePreviewToken('another-secret-of-sufficient-length!!')! })).status, 404);
  assert.equal((await preview({ [SITE_PREVIEW_HEADER]: mintSitePreviewToken(SECRET, Date.now() - 3_600_000)! })).status, 404);
  delete process.env.SITE_CONTENT_PREVIEW_SECRET;
  assert.equal((await preview({ [SITE_PREVIEW_HEADER]: mintSitePreviewToken(SECRET)! })).status, 404);
  assert.equal(selects.length, 0, 'the database is not even asked');
});

test('GET site-content/preview: a valid token gets the draft where there is one and the published copy elsewhere, never stored', async () => {
  rows = [
    section('hero', { draft: { ...(seed.hero as object), headline: { en: 'Draft headline', ur: '' } } }),
    section('about'),
    section('faq', { published: null, draft: seed.faq }),
    section('footer', { published: null, draft: null }),
  ];
  const res = await preview({ [SITE_PREVIEW_HEADER]: mintSitePreviewToken(SECRET)! });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  assert.match(res.headers.get('x-robots-tag') ?? '', /noindex/);
  const body = await res.json();
  assert.equal(body.data.sections.hero.headline.en, 'Draft headline');
  assert.deepEqual(body.data.sections.about, JSON.parse(JSON.stringify(seed.about)));
  assert.deepEqual(body.data.sections.faq, JSON.parse(JSON.stringify(seed.faq)));
  assert.equal(body.data.sections.footer, undefined);
  assert.ok(!JSON.stringify(body).includes('admin-secret-id'));
  // The live route is untouched by a draft.
  const live = await (await get()).json();
  assert.notEqual(live.data.sections.hero.headline.en, 'Draft headline');
});
