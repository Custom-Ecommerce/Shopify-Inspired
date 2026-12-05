import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, before, beforeEach, describe, test } from 'node:test';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { signPreviewLink } from '@/lib/preview-token';
import { Category, Product, Store } from '@/lib/services';
import { isLiveProduct, liveListFilter, liveProductFilter, previewListFilter, previewProductFilter } from '@/lib/storefront/live-product';

/*
 * Sprint 10 (EP-34.US01.T02, D-121): a product live only at the POS counter never reaches the storefront: not its product list (which search also uses), not
 * its product page, not the category list, not the seller's preview, and not the online checkout. A product saved before Sprint 10 (no channel) stays online,
 * and 'both' is online too. The stubbed models below apply the filters the routes send, so a row the route must not see genuinely is not returned.
 */

const SECRET = 'channel-test-secret-channel-test-secret';
const STORE = '65a000000000000000000011';
const CAT_SHARED = '65a0000000000000000000c1';
const CAT_COUNTER = '65a0000000000000000000c2';

type Row = Record<string, unknown>;
type Filter = Record<string, unknown>;

interface StubQuery {
  select: () => StubQuery;
  sort: () => StubQuery;
  skip: () => StubQuery;
  limit: () => StubQuery;
  populate: () => StubQuery;
  lean: () => Promise<unknown>;
}

const query = (result: unknown): StubQuery => {
  const q: StubQuery = { select: () => q, sort: () => q, skip: () => q, limit: () => q, populate: () => q, lean: async () => result };
  return q;
};

/** A small reading of the Mongo operators these filters use: equality, null, $ne, $in, $gt, $or and $elemMatch. */
function matches(row: Row, filter: Filter): boolean {
  return Object.entries(filter).every(([key, condition]) => {
    if (key === '$or') return (condition as Filter[]).some((part) => matches(row, part));
    const value = row[key];
    if (condition === null) return value === null || value === undefined;
    if (typeof condition === 'object' && !Array.isArray(condition)) {
      const ops = condition as Record<string, unknown>;
      if ('$ne' in ops) return value !== ops.$ne;
      if ('$in' in ops) return (ops.$in as unknown[]).includes(value);
      if ('$gt' in ops) return typeof value === 'number' && value > (ops.$gt as number);
      if ('$elemMatch' in ops) return Array.isArray(value) && value.some((item) => matches(item as Row, ops.$elemMatch as Filter));
      return false;
    }
    return String(value) === String(condition);
  });
}

function product(id: string, slug: string, extra: Row): Row {
  return {
    _id: '65a0000000000000000000' + id,
    store: STORE,
    slug,
    title: slug,
    minPrice: 1000,
    isPublished: true,
    isDemo: false,
    hideWhenOutOfStock: false,
    deletedAt: null,
    moderation: null,
    categories: [CAT_SHARED],
    variants: [{ _id: '65a0000000000000000000d' + id.charAt(1), title: 'Default', price: 1000, compareAtPrice: null, trackQuantity: true, stockQuantity: 5, optionValues: [], position: 0 }],
    ...extra,
  };
}

const ProductStub = Product as unknown as {
  find: (filter: Filter) => StubQuery;
  findOne: (filter: Filter) => StubQuery;
  countDocuments: (filter: Filter) => Promise<number>;
  distinct: (field: string, filter: Filter) => Promise<string[]>;
};
const StoreStub = Store as unknown as { findById: (id: string) => StubQuery; findOne: (filter: Filter) => StubQuery };
const CategoryStub = Category as unknown as { find: (filter: { store: string; _id: { $in: string[] } }) => StubQuery; findOne: (filter: Filter) => StubQuery };
const mongooseStub = mongoose as unknown as { connect: () => Promise<unknown> };

type Route<P> = (request: NextRequest, context: { params: Promise<P> }) => Promise<Response>;
let listGET: Route<{ id: string }>;
let detailGET: Route<{ id: string; slug: string }>;
let categoriesGET: Route<{ id: string }>;
let products: Row[];
let restore: () => void;

before(async () => {
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  listGET = (await import('../src/app/api/storefront/v1/stores/[id]/products/route')).GET;
  detailGET = (await import('../src/app/api/storefront/v1/stores/[id]/products/[slug]/route')).GET;
  categoriesGET = (await import('../src/app/api/storefront/v1/stores/[id]/categories/route')).GET;
});

beforeEach(() => {
  products = [
    product('b1', 'old-product', {}), // saved before Sprint 10: no channels field at all
    product('b2', 'online-only', { channels: 'online' }),
    product('b3', 'everywhere', { channels: 'both' }),
    product('b4', 'counter-only', { channels: 'pos', categories: [CAT_COUNTER] }),
  ];
  const categories = [
    { _id: CAT_SHARED, store: STORE, name: 'Shared', slug: 'shared', order: 0, description: null },
    { _id: CAT_COUNTER, store: STORE, name: 'Counter', slug: 'counter', order: 1, description: null },
  ];
  const saved = {
    secret: process.env.PREVIEW_TOKEN_SECRET,
    connect: mongooseStub.connect,
    sFindById: StoreStub.findById,
    sFindOne: StoreStub.findOne,
    pFind: ProductStub.find,
    pFindOne: ProductStub.findOne,
    pCount: ProductStub.countDocuments,
    pDistinct: ProductStub.distinct,
    cFind: CategoryStub.find,
    cFindOne: CategoryStub.findOne,
  };
  process.env.PREVIEW_TOKEN_SECRET = SECRET;
  mongooseStub.connect = async () => mongoose;
  StoreStub.findById = (id) => query(id === STORE ? { _id: STORE, slug: 'alpha', name: 'Alpha', status: 'active' } : null);
  StoreStub.findOne = () => query(null);
  ProductStub.find = (filter) => query(products.filter((row) => matches(row, filter)));
  ProductStub.findOne = (filter) => query(products.find((row) => matches(row, filter)) ?? null);
  ProductStub.countDocuments = async (filter) => products.filter((row) => matches(row, filter)).length;
  ProductStub.distinct = async (_field, filter) => [...new Set(products.filter((row) => matches(row, filter)).flatMap((row) => row.categories as string[]))];
  CategoryStub.find = (filter) => query(categories.filter((row) => row.store === filter.store && filter._id.$in.includes(row._id)));
  CategoryStub.findOne = (filter) => query(categories.find((row) => row.slug === filter.slug) ?? null);
  restore = () => {
    if (saved.secret === undefined) delete process.env.PREVIEW_TOKEN_SECRET;
    else process.env.PREVIEW_TOKEN_SECRET = saved.secret;
    mongooseStub.connect = saved.connect;
    StoreStub.findById = saved.sFindById;
    StoreStub.findOne = saved.sFindOne;
    ProductStub.find = saved.pFind;
    ProductStub.findOne = saved.pFindOne;
    ProductStub.countDocuments = saved.pCount;
    ProductStub.distinct = saved.pDistinct;
    CategoryStub.find = saved.cFind;
    CategoryStub.findOne = saved.cFindOne;
  };
});

afterEach(() => restore());

const get = (path: string, token?: string): NextRequest =>
  new NextRequest('http://seller.test/api/storefront/v1/stores/' + STORE + path, { headers: token === undefined ? {} : { 'x-markaz-preview': token } });

async function slugs(res: Response): Promise<string[]> {
  assert.equal(res.status, 200);
  return ((await res.json()) as { data: Array<{ slug: string }> }).data.map((row) => row.slug).sort();
}

describe('a POS-only product never reaches the storefront', () => {
  test('the filters every storefront read starts from leave POS-only out and keep old products', () => {
    for (const filter of [liveProductFilter(STORE), liveListFilter(STORE), previewProductFilter(STORE), previewListFilter(STORE)]) {
      assert.deepEqual(filter.channels, { $ne: 'pos' });
    }
    assert.equal(isLiveProduct({ isPublished: true, isDemo: false, deletedAt: null, moderation: null, channels: 'pos' }), false);
    for (const channels of [undefined, 'online', 'both']) {
      assert.equal(isLiveProduct({ isPublished: true, isDemo: false, deletedAt: null, moderation: null, channels }), true, String(channels));
    }
  });

  test('the product list (and so search) shows old, online and both products, never POS-only', async () => {
    assert.deepEqual(await slugs(await listGET(get('/products'), { params: Promise.resolve({ id: STORE }) })), ['everywhere', 'old-product', 'online-only']);
    assert.deepEqual(await slugs(await listGET(get('/products?q=counter'), { params: Promise.resolve({ id: STORE }) })), []);
  });

  test('the product page of a POS-only product is a 404; an old product still opens', async () => {
    assert.equal((await detailGET(get('/products/counter-only'), { params: Promise.resolve({ id: STORE, slug: 'counter-only' }) })).status, 404);
    assert.equal((await detailGET(get('/products/old-product'), { params: Promise.resolve({ id: STORE, slug: 'old-product' }) })).status, 200);
    assert.equal((await detailGET(get('/products/everywhere'), { params: Promise.resolve({ id: STORE, slug: 'everywhere' }) })).status, 200);
  });

  test('a category held only by POS-only products is not in the category list', async () => {
    assert.deepEqual(await slugs(await categoriesGET(get('/categories'), { params: Promise.resolve({ id: STORE }) })), ['shared']);
  });

  test("the seller's preview is the online store: POS-only is not in it either", async () => {
    const { token } = await signPreviewLink(STORE);
    assert.deepEqual(await slugs(await listGET(get('/products', token), { params: Promise.resolve({ id: STORE }) })), ['everywhere', 'old-product', 'online-only']);
    assert.equal((await detailGET(get('/products/counter-only', token), { params: Promise.resolve({ id: STORE, slug: 'counter-only' }) })).status, 404);
  });
});

describe('the online checkout reads the channel before it prices or reserves', () => {
  const source = (file: string): string => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib', 'storefront', file), 'utf8');

  test('the cart quote and the order select channels, so isLiveProduct can refuse a POS-only line (422 PRODUCT_UNAVAILABLE)', () => {
    for (const file of ['cart-quote-service.ts', 'order-service.ts']) {
      assert.match(source(file), /\.select\('[^']*\bchannels\b[^']*'\)/, file);
      assert.match(source(file), /isLiveProduct/, file);
    }
  });

  test('one stock pool: the online reservation decrements the shared variant stock with its compare-and-set, under the online filter', () => {
    const stock = source('stock.ts');
    assert.match(stock, /const owner = \{ _id: productId, \.\.\.liveProductFilter\(storeId\) \};/);
    assert.match(stock, /stockQuantity: \{ \$gte: qty \}/);
    assert.match(stock, /\$inc: \{ 'variants\.\$\.stockQuantity': -qty \}/);
    // S10-B3: only a counter sale passes its own rule; without it the conditional writes use the online owner filter above.
    assert.match(stock, /const match = options\.filter \? \{ _id: productId, \.\.\.options\.filter \} : owner;/);
    assert.match(stock, /\{ \.\.\.match, variants: \{ \$elemMatch: \{ _id: variantId, trackQuantity: true, stockQuantity: \{ \$gte: qty \} \} \} \}/);
  });
});
