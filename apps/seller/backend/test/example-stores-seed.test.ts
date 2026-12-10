import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as contractsNs from '@markaz/contracts';
import { unwrapCjs } from '@/lib/cjs';
// @ts-expect-error a plain .mjs script module without type declarations
import * as planNs from '../../../../scripts/lib/example-stores-plan.mjs';
// @ts-expect-error a plain .mjs script module without type declarations
import * as catalogueNs from '../../../../scripts/lib/example-stores-catalogue.mjs';

// Sprint 15 phase 5D: the example stores seed (scripts/seed-example-stores.mjs) decides everything in pure functions, checked here without a database:
// the target guard, the catalogue against the app's own request contracts, the deterministic plan (what makes a second run change nothing) and the
// manifest check.

const { productCreateRequestSchema, storeSettingsUpdateSchema, variantSetProblems } = unwrapCjs(contractsNs) as typeof contractsNs;
const plan = (planNs as any).default ?? planNs;
const catalogue = (catalogueNs as any).default ?? catalogueNs;
const { STORES, ACCOUNTS, CUSTOMERS, ALT_TEXT, customerPhone, customerEmail } = catalogue;

const fakeId = (n: number) => n.toString(16).padStart(24, '0');
const mediaIdOf = () => {
  const ids = new Map<string, string>();
  return (key: string) => {
    if (!ids.has(key)) ids.set(key, fakeId(ids.size + 1));
    return ids.get(key)!;
  };
};

test('the guard runs only on a local database whose name contains "throwaway"', () => {
  assert.deepEqual(plan.targetDecision('mongodb://127.0.0.1:27017/markaz_throwaway_v1'), { ok: true, reason: 'throwaway' });
  assert.equal(plan.targetDecision('mongodb://user:pw@localhost:27017/Markaz_THROWAWAY?authSource=admin').ok, true);
  assert.equal(plan.targetDecision('mongodb://127.0.0.1:27017/markaz').reason, 'not-a-throwaway-database');
  assert.equal(plan.targetDecision('mongodb://127.0.0.1:27017/').reason, 'not-a-throwaway-database');
  assert.equal(plan.targetDecision('mongodb://127.0.0.1:27017/markaz?db=throwaway').reason, 'not-a-throwaway-database');
  assert.equal(plan.targetDecision('').reason, 'no-database-address');
  assert.equal(plan.targetDecision(undefined).reason, 'no-database-address');
});

test('the guard refuses a hosted cluster even when the name says throwaway', () => {
  assert.equal(plan.targetDecision('mongodb+srv://u:p@cluster0.abcde.mongodb.net/markaz_throwaway').reason, 'hosted-cluster');
  assert.equal(plan.targetDecision('mongodb://u:p@shard-00.abcde.mongodb.net:27017,shard-01.abcde.mongodb.net:27017/throwaway').reason, 'hosted-cluster');
  for (const reason of ['no-database-address', 'hosted-cluster', 'not-a-throwaway-database']) assert.match(plan.REFUSAL_MESSAGES[reason], /Nothing was written/);
});

test('arguments: defaults, every flag, and unknown ones reported', () => {
  const base = plan.parseArgs(['--images=/a', '--manifest=/m.json']);
  assert.equal(base.dryRun, false);
  assert.equal(base.media, 'local');
  assert.equal(base.mediaBase, 'https://localhost:4100');
  const full = plan.parseArgs(['--dry-run', '--images=/a', '--manifest=/m.json', '--media=cloudinary']);
  assert.equal(full.dryRun, true);
  assert.equal(full.media, 'cloudinary');
  assert.deepEqual(full.errors, []);
  assert.ok(plan.parseArgs(['--images=/a', '--manifest=/m.json', '--bogus']).errors.length > 0);
  assert.ok(plan.parseArgs(['--images=/a', '--manifest=/m.json', '--media=s3']).errors.length > 0);
  assert.ok(plan.parseArgs([]).errors.length > 0, 'images and manifest are required');
});

test('imageSize reads PNG, JPEG and WebP headers, and pictureProblems applies the size rules', () => {
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);
  png.write('IHDR', 12, 'ascii');
  png.writeUInt32BE(512, 16);
  png.writeUInt32BE(512, 20);
  assert.deepEqual(plan.imageSize(png), { type: 'png', width: 512, height: 512 });
  assert.deepEqual(plan.pictureProblems('logo', { type: 'png', width: 512, height: 512 }), []);
  assert.equal(plan.pictureProblems('logo', { type: 'png', width: 512, height: 300 }).length, 1);
  assert.equal(plan.pictureProblems('logo', { type: 'png', width: 120, height: 120 }).length, 1);

  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x04, 0xb0, 0x06, 0x40, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(plan.imageSize(jpeg), { type: 'jpeg', width: 1600, height: 1200 });
  assert.deepEqual(plan.pictureProblems('hero', { type: 'jpeg', width: 1600, height: 1200 }), []);
  assert.equal(plan.pictureProblems('hero', { type: 'webp', width: 1000, height: 800 }).length, 1);

  const webp = Buffer.alloc(40);
  webp.write('RIFF', 0, 'ascii');
  webp.write('WEBPVP8X', 8, 'ascii');
  webp.writeUIntLE(1599, 24, 3);
  webp.writeUIntLE(1199, 27, 3);
  assert.deepEqual(plan.imageSize(webp), { type: 'webp', width: 1600, height: 1200 });
  assert.equal(plan.imageSize(Buffer.from('not an image')), null);
});

test('four stores, each with 8 to 12 products, one out of stock, PKR whole rupees and some compare-at prices', () => {
  assert.deepEqual(
    STORES.map((store: any) => [store.slug, store.theme]),
    [['bilal-basics', 'milli'], ['bilal-beauty', 'rang'], ['bilal-attar', 'noor'], ['bilal-time', 'stiletto']],
  );
  for (const store of STORES) {
    assert.ok(store.products.length >= 8 && store.products.length <= 12, store.key + ' product count');
    const variants = store.products.flatMap((product: any) => plan.variantsOf(product));
    assert.ok(variants.every((variant: any) => Number.isInteger(variant.price) && variant.price > 0), store.key + ' whole rupees');
    assert.ok(variants.some((variant: any) => variant.compareAtPrice > variant.price), store.key + ' has a compare-at price');
    const outOfStock = store.products.filter((product: any) => plan.variantsOf(product).every((variant: any) => variant.stock === 0));
    assert.equal(outOfStock.length, 1, store.key + ' has exactly one product out of stock');
    assert.ok(store.products.some((product: any) => product.featured === true), store.key + ' has featured products');
    assert.equal(store.discounts.length, 2, store.key + ' two discounts');
  }
});

test('Growth allows three stores per seller, so no account owns more than three', () => {
  const owned = new Map<string, number>();
  for (const store of STORES) owned.set(store.account, (owned.get(store.account) ?? 0) + 1);
  for (const [key, count] of owned) {
    assert.ok(count <= 3, key + ' owns ' + count);
    assert.ok(ACCOUNTS.some((account: any) => account.key === key));
  }
  for (const account of ACCOUNTS) assert.match(account.email, /\.test$/);
});

test('every product request passes the app\'s own create contract and variant rules', () => {
  for (const store of STORES) {
    const mediaId = mediaIdOf();
    for (const product of store.products) {
      const body = plan.productRequest(product, { categoryId: fakeId(999), mediaId });
      const parsed = productCreateRequestSchema.safeParse(body);
      assert.ok(parsed.success, store.key + '/' + product.slug + ': ' + (parsed.success ? '' : JSON.stringify(parsed.error.issues.slice(0, 3))));
      if (body.options) assert.deepEqual(variantSetProblems(body.options, body.variants), [], store.key + '/' + product.slug + ' variants');
      for (const key of product.images) assert.ok(ALT_TEXT[store.key]?.[key], store.key + '/' + key + ' has alt text');
    }
  }
});

test('every store settings request passes the app\'s own settings contract', () => {
  for (const store of STORES) {
    const parsed = storeSettingsUpdateSchema.safeParse(plan.settingsRequest(store, mediaIdOf()));
    assert.ok(parsed.success, store.key + ': ' + (parsed.success ? '' : JSON.stringify(parsed.error.issues.slice(0, 3))));
  }
});

test('the order plan covers every status, 25 to 60 orders over 45 days, repeat customers, several cities and a risk city', () => {
  for (const store of STORES) {
    const { orders } = plan.planStore(store);
    assert.ok(orders.length >= 25 && orders.length <= 60, store.key + ' order count');
    for (const status of plan.ORDER_STATUSES) assert.ok(orders.some((order: any) => order.status === status), store.key + ' has ' + status);
    assert.ok(orders.every((order: any) => order.daysAgo >= 0 && order.daysAgo < plan.SPAN_DAYS));
    const perCustomer = new Map<number, number>();
    for (const order of orders) perCustomer.set(order.customer, (perCustomer.get(order.customer) ?? 0) + 1);
    assert.ok([...perCustomer.values()].some((count) => count >= 2), store.key + ' has repeat customers');
    assert.ok(new Set(orders.map((order: any) => CUSTOMERS[order.customer][1])).size >= 4, store.key + ' several cities');
    assert.ok(orders.some((order: any) => CUSTOMERS[order.customer][1] === 'Quetta'), store.key + ' a flagged city');
    for (const order of orders.filter((row: any) => row.status === 'dispatched' || row.status === 'delivered' || row.status === 'returned')) {
      assert.ok(order.courier && order.trackingNumber && /^https:\/\/tracking\.example\.test\//.test(order.trackingUrl), store.key + ' tracking');
    }
    assert.ok(orders.some((order: any) => order.after?.kind === 'return'), store.key + ' returns');
    assert.ok(orders.some((order: any) => order.after?.kind === 'review'), store.key + ' reviews');
  }
});

test('the plan is deterministic and its keys are unique and stable, so a second run finds everything it made', () => {
  for (const store of STORES) {
    const first = plan.planStore(store);
    const second = plan.planStore(store);
    assert.deepEqual(first.orders, second.orders);
    assert.deepEqual(first.pos, second.pos);
    const keys = [...first.orders.map((order: any) => order.key), ...first.pos.flatMap((shift: any) => shift.sales.map((sale: any) => sale.key))];
    assert.equal(new Set(keys).size, keys.length, store.key + ' unique keys');
    assert.ok(keys.every((key: string) => key.startsWith('example-' + store.key + '-')));
  }
});

test('no line sells stock that is not there, and the order times run forward before "now"', () => {
  const now = Date.UTC(2026, 11, 10, 12);
  for (const store of STORES) {
    const { orders, endStock } = plan.planStore(store);
    for (const left of endStock.values()) assert.ok(left >= 0, store.key + ' stock never goes below zero');
    for (const order of orders) {
      const times = plan.orderTimes(order, now);
      assert.ok(times.placed < now);
      for (const value of Object.values(times)) if (typeof value === 'number') assert.ok(value >= times.placed && value < now);
    }
  }
});

test('the watch store has counter sales in shifts; the other stores have none', () => {
  for (const store of STORES) {
    const { pos } = plan.planStore(store);
    if (store.slug === 'bilal-time') {
      assert.ok(pos.length >= 1);
      for (const shift of pos) {
        assert.ok(shift.sales.length >= 1);
        for (const sale of shift.sales) {
          const total = sale.payments.reduce((sum: number, row: any) => sum + row.amount, 0);
          assert.ok(Number.isInteger(total) && total > 0);
        }
      }
    } else assert.equal(pos.length, 0, store.key);
  }
});

test('the visitor counters agree with the orders', () => {
  const now = Date.UTC(2026, 11, 10, 12);
  for (const store of STORES) {
    const { orders } = plan.planStore(store);
    const days = plan.planCounters(store, orders, now);
    assert.equal(days.reduce((sum: number, day: any) => sum + day.orders, 0), orders.length, store.key + ' every order on a day');
    for (const day of days) {
      assert.ok(day.checkoutStarts >= day.orders, store.key + ' ' + day.day + ' checkouts >= orders');
      assert.ok(day.addToCart >= day.checkoutStarts && day.productViews >= day.addToCart && day.visits >= day.productViews);
      assert.equal(day.views.length, day.productViews);
    }
  }
});

test('invented customers have synthetic phones and .test e-mails', () => {
  for (let i = 0; i < CUSTOMERS.length; i += 1) {
    assert.match(customerPhone(i), /^03\d{9}$/);
    assert.match(customerEmail(i), /@[a-z.]+\.test$/);
  }
});

const completeManifest = () => {
  let next = 1;
  const ids = (n: number) => Array.from({ length: n }, () => fakeId(next++));
  return {
    database: 'markaz_throwaway_v1',
    password: 'Example@Bilal2026',
    accounts: ACCOUNTS.map((account: any) => ({ key: account.key, id: fakeId(next++), email: account.email })),
    stores: Object.fromEntries(
      STORES.map((store: any) => {
        const media = ids(5);
        return [
          store.key,
          {
            id: fakeId(next++),
            slug: store.slug,
            theme: store.theme,
            ownerEmail: ACCOUNTS.find((account: any) => account.key === store.account).email,
            ...Object.fromEntries(Object.entries(plan.MANIFEST_STORE_LISTS).map(([list, min]) => [list, list === 'media' ? media : ids(min as number)])),
            cloudinaryPublicIds: media.map((_, index) => 'example-stores/' + store.key + '/' + index),
            posShifts: store.pos ? ids(1) : [],
            posSales: store.pos ? ids(2) : [],
          },
        ];
      }),
    ),
  };
};

test('a complete manifest passes and each kind of gap is reported', () => {
  assert.deepEqual(plan.manifestProblems(completeManifest()), []);

  const noStore = completeManifest() as any;
  delete noStore.stores['bilal-attar'];
  assert.ok(plan.manifestProblems(noStore).some((line: string) => line.startsWith('bilal-attar: missing')));

  const fewOrders = completeManifest() as any;
  fewOrders.stores['bilal-beauty'].orders = fewOrders.stores['bilal-beauty'].orders.slice(0, 3);
  assert.ok(plan.manifestProblems(fewOrders).some((line: string) => line.startsWith('bilal-beauty: orders has 3')));

  const twice = completeManifest() as any;
  twice.stores['bilal-basics'].discounts = [twice.stores['bilal-basics'].discounts[0], twice.stores['bilal-basics'].discounts[0]];
  assert.ok(plan.manifestProblems(twice).some((line: string) => line.includes('lists an id twice')));

  const noPos = completeManifest() as any;
  noPos.stores['bilal-time'].posSales = [];
  assert.ok(plan.manifestProblems(noPos).some((line: string) => line === 'bilal-time: posSales missing'));

  const publicIds = completeManifest() as any;
  publicIds.stores['bilal-time'].cloudinaryPublicIds.pop();
  assert.ok(plan.manifestProblems(publicIds).some((line: string) => line.includes('cloudinaryPublicIds')));

  const realDb = completeManifest() as any;
  realDb.database = 'markaz';
  assert.ok(plan.manifestProblems(realDb).includes('database: not a throwaway database'));
});
