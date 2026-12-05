import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { AuditLog, Media, Order, PlatformSettingsModel, Product, signSession, Store, User } from '@/lib/services';
import { SELLER_AUDIENCE } from '@/lib/accounts';
import { settleRevalidations } from '../src/lib/revalidate';
import { settleAdminCalls } from '../src/lib/admin-go-live';
import { newStoreStatus } from '../src/lib/workspace';
import { computeTotals, priceCart } from '../src/lib/storefront/pricing';

// Sprint 4 EP-04 (D-094, D-088, D-095): PATCH /api/stores/:id, GET .../settings, readiness, go-live, and the delivery
// pricing. Models are stubbed; no database. The storefront purge is observed through a stubbed fetch.

const SECRET = 'x'.repeat(40);
const USER_A = '65a000000000000000000001';
const USER_B = '65a000000000000000000002';
const ADMIN = '65a000000000000000000003';
const STORE_A = '65a000000000000000000011';
const STORE_B = '65a000000000000000000012';
const LOGO = '65a0000000000000000c0001';
const FOREIGN_MEDIA = '65a0000000000000000c0002';
const T0 = new Date('2026-11-14T10:00:00Z');

const StoreModel = Store as any;
const MediaModel = Media as any;
const ProductModel = Product as any;
const AuditModel = AuditLog as any;
const SettingsModel = PlatformSettingsModel as any;
const UserModel = User as any;
const OrderModel = Order as any;

let stores: Record<string, Record<string, any>>;
let audits: Array<Record<string, any>> = [];
let purges: string[] = [];
let publishedProduct = true;
let approvalRequired = false;
let emailVerified = true;
let tokenA = '';
let tokenB = '';
let tokenAdmin = '';
let restore: () => void = () => {};
let patch: (r: NextRequest, c: { params: Promise<{ id: string }> }) => Promise<Response>;
let settingsGET: (r: NextRequest, c: { params: Promise<{ id: string }> }) => Promise<Response>;
let readinessGET: (r: NextRequest, c: { params: Promise<{ id: string }> }) => Promise<Response>;
let goLivePOST: (r: NextRequest, c: { params: Promise<{ id: string }> }) => Promise<Response>;

before(async () => {
  process.env.SELLER_AUTH_SECRET = SECRET;
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  tokenA = await signSession({ sub: USER_A, role: 'seller' }, SECRET, SELLER_AUDIENCE);
  tokenB = await signSession({ sub: USER_B, role: 'seller' }, SECRET, SELLER_AUDIENCE);
  tokenAdmin = await signSession({ sub: ADMIN, role: 'admin' }, SECRET, SELLER_AUDIENCE);
  patch = (await import('../src/app/api/stores/[id]/route')).PATCH;
  settingsGET = (await import('../src/app/api/stores/[id]/settings/route')).GET;
  readinessGET = (await import('../src/app/api/stores/[id]/readiness/route')).GET;
  goLivePOST = (await import('../src/app/api/stores/[id]/go-live/route')).POST;
});

const chain = (value: () => unknown) => {
  const q: any = { select: () => q, sort: () => q, lean: async () => value() };
  return q;
};
const same = (a: unknown, b: unknown) => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : String(a) === String(b));

beforeEach(() => {
  stores = {
    [STORE_A]: { _id: STORE_A, owner: USER_A, slug: 'zara', name: 'Zara Lawn', status: 'pending', storefront: { deliveryRate: 250 }, paymentSettings: {}, updatedAt: T0 },
    [STORE_B]: { _id: STORE_B, owner: USER_B, slug: 'bilal', name: 'Bilal Shoes', status: 'pending', storefront: {}, paymentSettings: {}, updatedAt: T0 },
  };
  audits = [];
  purges = [];
  publishedProduct = true;
  approvalRequired = false;
  emailVerified = true;
  process.env.STOREFRONT_URL = 'https://markazify.com';
  process.env.REVALIDATE_SECRET = 'r'.repeat(40);
  const saved = {
    connect: (mongoose as any).connect,
    fetch: globalThis.fetch,
    store: Object.fromEntries(['findOne', 'findOneAndUpdate', 'exists', 'findById'].map((m) => [m, StoreModel[m]])),
    media: Object.fromEntries(['exists', 'findOne'].map((m) => [m, MediaModel[m]])),
    product: Object.fromEntries(['exists', 'countDocuments'].map((m) => [m, ProductModel[m]])),
    audit: AuditModel.create,
    settings: SettingsModel.findOne,
    user: UserModel.findById,
    order: OrderModel.updateMany,
  };
  (mongoose as any).connect = async () => mongoose;
  globalThis.fetch = (async (url: string) => {
    purges.push(String(url));
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  StoreModel.findOne = (filter: any) =>
    chain(() => {
      const row = stores[String(filter._id)];
      if (!row || (filter.owner !== undefined && !same(row.owner, filter.owner))) return null;
      return structuredClone(row);
    });
  StoreModel.exists = async (filter: any) => (stores[String(filter._id)] && same(stores[String(filter._id)]!.owner, filter.owner) ? { _id: filter._id } : null);
  StoreModel.findById = (id: unknown) => chain(() => (stores[String(id)] ? { slug: stores[String(id)]!.slug } : null));
  StoreModel.findOneAndUpdate = (filter: any, update: any) =>
    chain(() => {
      const row = stores[String(filter._id)];
      if (!row || !same(row.owner, filter.owner)) return null;
      if ('updatedAt' in filter && !same(row.updatedAt, filter.updatedAt)) return null;
      if ('status' in filter && row.status !== filter.status) return null;
      Object.assign(row, structuredClone(update.$set ?? {}));
      row.updatedAt = new Date(row.updatedAt.getTime() + 1000);
      return structuredClone(row);
    });
  MediaModel.exists = async (filter: any) => (String(filter._id) === LOGO && String(filter.store) === STORE_A ? { _id: LOGO } : null);
  MediaModel.findOne = (filter: any) => chain(() => (String(filter._id) === LOGO ? { url: 'https://res.cloudinary.com/x/logo.png' } : null));
  ProductModel.exists = async () => (publishedProduct ? { _id: 'p' } : null);
  ProductModel.countDocuments = async () => 0;
  AuditModel.create = async (doc: Record<string, any>) => {
    audits.push(doc);
    return { _id: new mongoose.Types.ObjectId() };
  };
  SettingsModel.findOne = () => chain(() => ({ storeApprovalRequired: approvalRequired }));
  UserModel.findById = () => chain(() => ({ emailVerifiedAt: emailVerified ? T0 : null }));
  OrderModel.updateMany = () => {
    throw new Error('a store settings save must never touch an order');
  };
  restore = () => {
    (mongoose as any).connect = saved.connect;
    globalThis.fetch = saved.fetch;
    for (const [m, fn] of Object.entries(saved.store)) StoreModel[m] = fn;
    for (const [m, fn] of Object.entries(saved.media)) MediaModel[m] = fn;
    for (const [m, fn] of Object.entries(saved.product)) ProductModel[m] = fn;
    AuditModel.create = saved.audit;
    SettingsModel.findOne = saved.settings;
    UserModel.findById = saved.user;
    OrderModel.updateMany = saved.order;
    delete process.env.STOREFRONT_URL;
    delete process.env.REVALIDATE_SECRET;
  };
});

afterEach(() => restore());

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (id: string, token: string, body?: unknown, method = 'PATCH') =>
  new NextRequest('http://seller.test/api/stores/' + id, {
    method,
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const save = (body: unknown, token = tokenA, id = STORE_A) => patch(req(id, token, body), params(id));
const fieldOf = async (res: Response) => ((await res.json()) as { field?: string }).field;

// ------------------------------------------------------------------------------------------------------- PATCH

test('a save is stored, read back in the settings shape, and purges the storefront exactly once', async () => {
  const res = await save({
    profile: { name: '  Zara   Lawn House ', contactPhone: '0300 1234567', city: 'Lahore', description: 'Lawn and chiffon.\nNew stock weekly.' },
    delivery: { defaultRate: 200, freeOver: 5000, cityRates: [{ city: 'karachi', rate: 300 }], estimate: '2 to 4 days' },
    branding: { logo: LOGO },
    social: { instagram: 'https://www.instagram.com/zaralawn' },
  });
  assert.equal(res.status, 200);
  const { settings } = (await res.json()) as { settings: any };
  assert.equal(settings.profile.name, 'Zara Lawn House');
  assert.equal(settings.profile.contactPhone, '+923001234567');
  assert.deepEqual(settings.delivery, { defaultRate: 200, freeOver: 5000, cityRates: [{ city: 'Karachi', rate: 300 }], estimate: '2 to 4 days' });
  assert.deepEqual(settings.branding.logo, { id: LOGO, url: 'https://res.cloudinary.com/x/logo.png' });
  assert.equal(settings.social.instagram, 'https://www.instagram.com/zaralawn');
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 200);
  assert.equal(stores[STORE_A]!.slug, 'zara');

  await settleRevalidations();
  assert.equal(purges.filter((url) => url.includes('/api/revalidate')).length, 1);
  assert.equal(audits[0]!.action, 'store.settings');

  const read = await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A));
  assert.deepEqual(((await read.json()) as { settings: any }).settings.delivery, settings.delivery);
});

test('invalid input is a 400 that names the field; HTML is refused', async () => {
  assert.equal(await fieldOf(await save({ delivery: { defaultRate: -1 } })), 'delivery.defaultRate');
  assert.equal(await fieldOf(await save({ delivery: { defaultRate: 99.5 } })), 'delivery.defaultRate');
  assert.equal(await fieldOf(await save({ profile: { contactPhone: '12345' } })), 'profile.contactPhone');
  assert.equal(await fieldOf(await save({ profile: { description: '<script>x</script>' } })), 'profile.description');
  assert.equal(await fieldOf(await save({ delivery: { cityRates: [{ city: 'Atlantis', rate: 100 }] } })), 'delivery.cityRates.0.city');
  assert.equal(await fieldOf(await save({ social: { facebook: 'http://evil.example.com' } })), 'social.facebook');
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'nothing was written');
});

test('the slug cannot change: sending it is a 400 naming "slug"', async () => {
  const res = await save({ slug: 'new-slug', profile: { name: 'Zara' } });
  assert.equal(res.status, 400);
  assert.equal(await fieldOf(res), 'slug');
  assert.equal(stores[STORE_A]!.slug, 'zara');
});

test('an admin session and Seller B are refused, and the store is unchanged', async () => {
  assert.equal((await save({ profile: { name: 'Taken over' } }, tokenAdmin)).status, 403);
  assert.equal((await save({ profile: { name: 'Taken over' } }, tokenB)).status, 403);
  assert.equal(stores[STORE_A]!.name, 'Zara Lawn');
  assert.equal((await settingsGET(req(STORE_A, tokenB, undefined, 'GET'), params(STORE_A))).status, 403);
});

test('the last payment method cannot be switched off', async () => {
  assert.equal(await fieldOf(await save({ payments: { codEnabled: false, cardEnabled: false } })), 'payments.codEnabled');
  stores[STORE_A]!.paymentSettings = { cardEnabled: false };
  const res = await save({ payments: { codEnabled: false } });
  assert.equal(res.status, 400);
  assert.equal(await fieldOf(res), 'payments.codEnabled');
  // Card only needs a theme with card checkout (SB-11); the default theme has none, so this store uses Stiletto. Sprint 5: and card has to be
  // available on the platform (the switch and Stripe), or COD cannot go off at all (see the NO_USABLE_PAYMENT_METHOD tests below).
  stores[STORE_A]!.storefront.activeTheme = 'stiletto';
  await withCardEnv(CARD_ON, async () => assert.equal((await save({ payments: { cardEnabled: true, codEnabled: false } })).status, 200));
});

type Body = { code?: string; field?: string; error?: string; errors?: Array<{ message: string }> };

test('Sprint 7 (D-115), S11-B1: a store with no theme, or on a removed theme, renders Stiletto, so COD may go off while card is available (no theme blocks card)', async () => {
  // STORE_A has no theme set: it renders with the fallback, Stiletto, which takes card.
  await withCardEnv(CARD_ON, async () => {
    const res = await save({ payments: { codEnabled: false, cardEnabled: true } });
    assert.equal(res.status, 200);
    assert.equal(stores[STORE_A]!.paymentSettings.codEnabled, false);
  });
  // A store still holding a removed theme (an unknown slug, S11-B1) renders Stiletto as well.
  stores[STORE_A]!.paymentSettings = {};
  stores[STORE_A]!.storefront.activeTheme = 'retired-theme';
  await withCardEnv(CARD_ON, async () => assert.equal((await save({ payments: { codEnabled: false, cardEnabled: true } })).status, 200));
});

test('SB-11: COD stays switchable and card can be added on any theme', async () => {
  assert.equal((await save({ payments: { codEnabled: true, cardEnabled: false } })).status, 200);
  assert.equal((await save({ payments: { codEnabled: true, cardEnabled: true } })).status, 200);
});

test('Sprint 7 (D-115): a switch to a coming soon or archived theme is refused 422 THEME_NOT_AVAILABLE (theme.activeTheme), and nothing is written', async () => {
  stores[STORE_A]!.storefront.activeTheme = 'stiletto';
  for (const slug of ['farooq', 'perfecto', 'minimal']) {
    const res = await save({ theme: { activeTheme: slug } });
    assert.equal(res.status, 422, slug);
    const body = (await res.json()) as Body;
    assert.equal(body.code, 'THEME_NOT_AVAILABLE', slug);
    assert.equal(body.field, 'theme.activeTheme', slug);
    assert.match(body.errors?.[0]?.message ?? '', /not available yet/, slug);
    assert.equal(stores[STORE_A]!.storefront.activeTheme, 'stiletto', 'the theme is unchanged');
  }
  assert.equal(audits.length, 0);
  // A slug nobody has heard of (also a removed theme, S11-B1) is still a 400 (the form is wrong, not the theme).
  const unknown = await save({ theme: { activeTheme: 'no-such-theme' } });
  assert.equal(unknown.status, 400);
  assert.equal(await fieldOf(unknown), 'theme.activeTheme');
  // The one available theme is accepted.
  assert.equal((await save({ theme: { activeTheme: 'stiletto' } })).status, 200);
});

test('S11-B9d1: Milli, Rang and Noor are connected: a store that chooses one renders it, with no notice', async () => {
  for (const slug of ['milli', 'rang', 'noor']) {
    stores[STORE_A]!.storefront.activeTheme = 'stiletto';
    const res = await save({ theme: { activeTheme: slug } });
    assert.equal(res.status, 200, slug);
    assert.equal(stores[STORE_A]!.storefront.activeTheme, slug);
    const { settings } = (await res.json()) as { settings: any };
    assert.equal(settings.theme.activeTheme, slug);
    assert.equal(settings.theme.unavailableTheme, null);
    assert.equal(settings.theme.supportsCardCheckout, false, 'card checkout is not flagged until it is tested');
  }
});

test('S11-B1: a store still on a removed theme can save its other settings, and its settings say it renders Stiletto', async () => {
  stores[STORE_A]!.storefront.activeTheme = 'retired-theme';
  stores[STORE_A]!.paymentSettings = { codEnabled: false, cardEnabled: true };
  assert.equal((await save({ delivery: { defaultRate: 100 } })).status, 200);
  assert.equal(stores[STORE_A]!.storefront.activeTheme, 'retired-theme', 'saving something else never rewrites the theme');
  const read = await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A));
  const { settings } = (await read.json()) as { settings: any };
  assert.equal(settings.theme.activeTheme, 'stiletto');
  assert.equal(settings.theme.unavailableTheme, 'retired-theme');
  assert.equal(settings.theme.supportsCardCheckout, true);
});

test('Sprint 7 (D-115): a coming soon or unknown theme reads as not available too; a store with no theme or a working one has no notice', async () => {
  for (const slug of ['farooq', 'no-such-theme']) {
    stores[STORE_A]!.storefront.activeTheme = slug;
    const { settings } = (await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any };
    assert.equal(settings.theme.activeTheme, 'stiletto', slug);
    assert.equal(settings.theme.unavailableTheme, slug, slug);
  }
  delete stores[STORE_A]!.storefront.activeTheme;
  const none = (await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any };
  assert.equal(none.settings.theme.activeTheme, 'stiletto');
  assert.equal(none.settings.theme.unavailableTheme, null);
  stores[STORE_A]!.storefront.activeTheme = 'stiletto';
  const ok = (await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any };
  assert.equal(ok.settings.theme.unavailableTheme, null);
});

test('Sprint 7 (D-115, CO-81): GET /api/themes lists the choosable themes (S11-B9d1: all four connected), preview image and card flag; nothing is premium or locked (S11-B1)', async () => {
  const list = await (await import('../src/app/api/themes/route')).GET(
    new NextRequest('http://seller.test/api/themes', { headers: { authorization: 'Bearer ' + tokenA } }),
  );
  assert.equal(list.status, 200);
  const { themes } = (await list.json()) as { themes: Array<{ slug: string; name: string; previewImage: string | null; supportsCardCheckout: boolean; isDefaultForNewStores: boolean }> };
  assert.deepEqual(themes.map((t) => t.slug), ['stiletto', 'milli', 'rang', 'noor']);
  assert.deepEqual((themes as unknown as Array<{ connected: boolean }>).map((t) => t.connected), [true, true, true, true]);
  for (const theme of themes as unknown as Array<{ bestFor: { niches: string[]; summary: string } }>) assert.ok(theme.bestFor.niches.length > 0 && theme.bestFor.summary !== '');
  assert.deepEqual(themes.slice(1).map((t) => t.supportsCardCheckout), [false, false, false]);
  assert.equal(themes[0]!.name, 'Stiletto');
  assert.equal(themes[0]!.supportsCardCheckout, true);
  assert.equal(themes[0]!.isDefaultForNewStores, true);
  assert.equal(themes[0]!.previewImage, 'https://markazify.com/theme-previews/stiletto.svg');
  for (const hidden of ['farooq', 'perfecto', 'minimal']) assert.ok(!themes.some((t) => t.slug === hidden), hidden);
  for (const theme of themes as Array<Record<string, unknown>>) assert.equal('locked' in theme || 'premium' in theme, false, 'S11-B1: no plan lock on any theme');
});

test('Sprint 7 (CO-81): the preview image falls back to its plain path without a usable STOREFRONT_URL, and a theme without one has null', async () => {
  const { previewImageUrl } = await import('../src/lib/theme-preview');
  assert.equal(previewImageUrl('/theme-previews/stiletto.svg', 'https://markazify.com'), 'https://markazify.com/theme-previews/stiletto.svg');
  assert.equal(previewImageUrl('/theme-previews/stiletto.svg', 'http://localhost:3000'), 'http://localhost:3000/theme-previews/stiletto.svg');
  assert.equal(previewImageUrl('/theme-previews/stiletto.svg', undefined), '/theme-previews/stiletto.svg');
  assert.equal(previewImageUrl('/theme-previews/stiletto.svg', 'not a url'), '/theme-previews/stiletto.svg');
  assert.equal(previewImageUrl(undefined, 'https://markazify.com'), null);
  assert.equal(previewImageUrl('', 'https://markazify.com'), null);
});

test('Sprint 7 (CO-81): the Stiletto preview file exists in the storefront public folder and is a plain SVG (no script, no outside link)', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const file = fileURLToPath(new URL('../../../storefront/public/theme-previews/stiletto.svg', import.meta.url));
  const svg = readFileSync(file, 'utf8');
  assert.match(svg, /^<svg\b/);
  assert.doesNotMatch(svg, /<script|href=|xlink:|on[a-z]+=/i);
});

test('payout details are shown masked and audited without the account number', async () => {
  const res = await save({ payout: { method: 'bank', accountTitle: 'Zara Lawn', accountNumber: 'PK36 SCBL 0000 0011 2345 6702', bankName: 'Standard Chartered' } });
  assert.equal(res.status, 200);
  const { settings } = (await res.json()) as { settings: any };
  assert.equal(settings.payout.accountNumberMasked, '••••6702');
  assert.equal(JSON.stringify(settings).includes('SCBL0000001123456702'), false);
  assert.equal(JSON.stringify(audits).includes('SCBL'), false, 'the audit never holds the number');
  assert.deepEqual(audits[0]!.details.payout, { method: 'bank', last4: '6702' });
  assert.equal(await fieldOf(await save({ payout: { method: 'jazzcash', accountTitle: 'Zara', accountNumber: '12345678', bankName: null } })), 'payout.accountNumber');
  assert.equal(await fieldOf(await save({ payout: { method: 'bank', accountTitle: 'Zara', accountNumber: 'PK36SCBL0000001123456702' } })), 'payout.bankName');
});

test('a wallet payout can be sent without a bank name (found by the Sprint 4 verification)', async () => {
  const res = await save({ payout: { method: 'easypaisa', accountTitle: 'Zara', accountNumber: '03451234567' } });
  assert.equal(res.status, 200);
  const { settings } = (await res.json()) as { settings: any };
  assert.equal(settings.payout.method, 'easypaisa');
  assert.equal(settings.payout.bankName, null);
  assert.equal(settings.payout.accountNumberMasked, '••••4567');
});

test('S11-B1 (owner decision 2026-11-28): a Free seller can pick any theme; a theme change never reads the plan', async () => {
  const { setPlanLoader } = await import('../src/lib/plan');
  setPlanLoader(async () => {
    throw new Error('a theme change must not read the plan');
  });
  try {
    stores[STORE_A]!.storefront.activeTheme = 'retired-theme';
    const { unwrapCjs } = await import('../src/lib/cjs');
    const themesNs = await import('@markaz/platform-kit/themes');
    const themes: typeof themesNs = unwrapCjs(themesNs);
    for (const theme of themes.listSellerThemes()) {
      const res = await save({ theme: { activeTheme: theme.slug } });
      assert.equal(res.status, 200, theme.slug);
      assert.equal(stores[STORE_A]!.storefront.activeTheme, theme.slug);
    }
  } finally {
    setPlanLoader(null);
  }
});

test('only an available theme can be chosen; media must belong to the store', async () => {
  const coming = await save({ theme: { activeTheme: 'farooq' } });
  assert.equal(coming.status, 422);
  assert.equal(await fieldOf(coming), 'theme.activeTheme');
  assert.equal((await save({ theme: { activeTheme: 'stiletto' } })).status, 200);
  assert.equal(stores[STORE_A]!.storefront.activeTheme, 'stiletto');
  assert.equal(await fieldOf(await save({ branding: { banner: FOREIGN_MEDIA } })), 'branding.banner');
});

test('a save on a stale copy loses with 409 and writes nothing', async () => {
  const realFind = StoreModel.findOne;
  StoreModel.findOne = (filter: any) => chain(async () => ({ ...(await realFind(filter).lean()), updatedAt: new Date(0) }));
  const res = await save({ profile: { name: 'Lost race' } });
  assert.equal(res.status, 409);
  assert.equal(stores[STORE_A]!.name, 'Zara Lawn');
});

// ------------------------------------------------------------------------------------------- readiness and go-live

const readiness = async () => (await (await readinessGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { ready: boolean; missing: string[] };
const goLive = () => goLivePOST(req(STORE_A, tokenA, undefined, 'POST'), params(STORE_A));
const complete = () => {
  stores[STORE_A]!.storefront = { deliveryRate: 0, contactPhone: '+923001234567', city: 'Lahore' };
  stores[STORE_A]!.payoutDetails = { method: 'easypaisa', accountTitle: 'Zara', accountNumber: '03001234567', bankName: null };
};

test('readiness lists every missing item', async () => {
  stores[STORE_A]!.storefront = {};
  publishedProduct = false;
  emailVerified = false;
  const result = await readiness();
  assert.equal(result.ready, false);
  assert.deepEqual(result.missing, ['profile', 'delivery', 'payout', 'product', 'email']);
});

// Sprint 5 EP-11.US04.T03: when every published product has nothing to buy, the checklist WARNS and never blocks.
test('Sprint 5: a store whose published products are all out of stock gets a stock warning, still ready, and can go live', async () => {
  complete();
  ProductModel.exists = async (filter: any) => (filter.variants?.$elemMatch ? null : { _id: 'p' });
  const result = (await readiness()) as { ready: boolean; missing: string[]; warnings?: Array<{ key: string; label: string; tab: string }> };
  assert.equal(result.ready, true, 'a warning is not a blocker');
  assert.deepEqual(result.missing, []);
  assert.equal(result.warnings?.length, 1);
  assert.equal(result.warnings?.[0]?.key, 'stock');
  assert.equal(result.warnings?.[0]?.tab, 'inventory');
  assert.match(result.warnings?.[0]?.label ?? '', /out of stock/i);
  assert.equal((await goLive()).status, 200);
  assert.equal(stores[STORE_A]!.status, 'active');
});

test('Sprint 5: the buyable test is the storefront rule (no tracking, or stock above 0), and a store with stock has no warnings field', async () => {
  complete();
  let seen: any = null;
  ProductModel.exists = async (filter: any) => {
    if (filter.variants?.$elemMatch) seen = filter.variants.$elemMatch;
    return { _id: 'p' };
  };
  const result = (await readiness()) as { ready: boolean; warnings?: unknown };
  assert.equal(result.ready, true);
  assert.equal('warnings' in result, false);
  assert.deepEqual(seen, { $or: [{ trackQuantity: false }, { stockQuantity: { $gt: 0 } }] });
});

test('Sprint 5: with no published product at all there is the product item to fix, and no stock warning on top', async () => {
  complete();
  publishedProduct = false;
  const result = (await readiness()) as { missing: string[]; warnings?: unknown };
  assert.deepEqual(result.missing, ['product']);
  assert.equal('warnings' in result, false);
});

// Sprint 5 EP-11.US04.T01 (D-107): COD-only mode in the settings answer and the checklist.
const CARD_ENV = ['CARD_CHECKOUT_ENABLED', 'STRIPE_SECRET_KEY', 'STRIPE_ORDER_WEBHOOK_SECRET'] as const;
/** The platform offers card: the switch is on and Stripe is configured (STOREFRONT_URL is set by every test). */
const CARD_ON = { STRIPE_SECRET_KEY: 'sk_test_stub', STRIPE_ORDER_WEBHOOK_SECRET: 'whsec_stub', CARD_CHECKOUT_ENABLED: 'true' } as const;
async function withCardEnv(values: Partial<Record<(typeof CARD_ENV)[number], string>>, run: () => Promise<void>): Promise<void> {
  const saved = Object.fromEntries(CARD_ENV.map((key) => [key, process.env[key]]));
  for (const key of CARD_ENV) delete process.env[key];
  Object.assign(process.env, values);
  try {
    await run();
  } finally {
    for (const key of CARD_ENV) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}
const cardAvailable = async () => ((await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any }).settings.payments.cardAvailable;

test('Sprint 5: the settings answer reports cardAvailable false while CARD_CHECKOUT_ENABLED is off, even with every Stripe value set', async () => {
  const stripe = { STRIPE_SECRET_KEY: 'sk_test_stub', STRIPE_ORDER_WEBHOOK_SECRET: 'whsec_stub' };
  await withCardEnv({}, async () => assert.equal(await cardAvailable(), false));
  await withCardEnv({ ...stripe }, async () => assert.equal(await cardAvailable(), false, 'keys alone do not turn card on'));
  await withCardEnv({ ...stripe, CARD_CHECKOUT_ENABLED: 'false' }, async () => assert.equal(await cardAvailable(), false));
  await withCardEnv({ CARD_CHECKOUT_ENABLED: 'true' }, async () => assert.equal(await cardAvailable(), false, 'the switch alone is not enough without Stripe'));
  await withCardEnv({ ...stripe, CARD_CHECKOUT_ENABLED: 'true' }, async () => assert.equal(await cardAvailable(), true));
});

test('Sprint 5: a store that is card only does not pass the payment check while card is off, and does when the platform offers card', async () => {
  complete();
  stores[STORE_A]!.paymentSettings = { codEnabled: false, cardEnabled: true };
  await withCardEnv({}, async () => assert.ok(((await readiness()) as { missing: string[] }).missing.includes('payment')));
  await withCardEnv({ STRIPE_SECRET_KEY: 'sk_test_stub', STRIPE_ORDER_WEBHOOK_SECRET: 'whsec_stub', CARD_CHECKOUT_ENABLED: 'true' }, async () =>
    assert.equal(((await readiness()) as { missing: string[] }).missing.includes('payment'), false),
  );
  stores[STORE_A]!.paymentSettings = { codEnabled: true, cardEnabled: false };
  await withCardEnv({}, async () => assert.equal(((await readiness()) as { missing: string[] }).missing.includes('payment'), false, 'COD alone is a payment method'));
});

test('go-live is refused with 422 and the missing items until the checklist passes', async () => {
  publishedProduct = false;
  const res = await goLive();
  assert.equal(res.status, 422);
  const body = (await res.json()) as { code: string; missing: string[] };
  assert.equal(body.code, 'STORE_NOT_READY');
  assert.ok(body.missing.includes('product'));
  assert.equal(stores[STORE_A]!.status, 'pending');
});

test('go-live without approval required makes the store active at once and purges the storefront', async () => {
  complete();
  const res = await goLive();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'active', waitingForApproval: false, message: 'Your store is live.' });
  assert.equal(stores[STORE_A]!.status, 'active');
  await settleRevalidations();
  assert.ok(purges.some((url) => url.includes('/api/revalidate')));
});

test('go-live with approval required keeps the store pending and says it waits for approval', async () => {
  complete();
  approvalRequired = true;
  const res = await goLive();
  const body = (await res.json()) as { status: string; waitingForApproval: boolean };
  assert.deepEqual([body.status, body.waitingForApproval], ['pending', true]);
  assert.equal(stores[STORE_A]!.status, 'pending');
  assert.ok(stores[STORE_A]!.goLiveRequestedAt instanceof Date);
});

// D-098 A2: the admin backend is told once, and a failure never fails go-live.
const ADMIN_PATH = '/api/internal/stores/go-live';
const withAdminBridge = (): (() => void) => {
  process.env.ADMIN_BACKEND_API_URL = 'http://admin.test';
  process.env.SYNC_KEY_ID_CURRENT = 'k-test';
  process.env.SYNC_SECRET_CURRENT = 'y'.repeat(40);
  return () => {
    delete process.env.ADMIN_BACKEND_API_URL;
    delete process.env.SYNC_KEY_ID_CURRENT;
    delete process.env.SYNC_SECRET_CURRENT;
  };
};

test('go-live tells the admin backend once; a repeat go-live is a no-op and does not call again', async () => {
  const done = withAdminBridge();
  try {
    complete();
    assert.equal((await goLive()).status, 200);
    await settleAdminCalls();
    assert.equal(purges.filter((url) => url.includes(ADMIN_PATH)).length, 1);
    const again = await goLive();
    assert.equal(again.status, 200);
    await settleAdminCalls();
    assert.equal(purges.filter((url) => url.includes(ADMIN_PATH)).length, 1);
    assert.equal(stores[STORE_A]!.status, 'active');
  } finally {
    done();
  }
});

test('an approval request is reported to the admin backend as pending', async () => {
  const done = withAdminBridge();
  const original = globalThis.fetch;
  let sent: { body: any; headers: Record<string, string> } | null = null;
  globalThis.fetch = (async (url: string, init: any) => {
    if (String(url).includes(ADMIN_PATH)) sent = { body: JSON.parse(init.body), headers: init.headers };
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    complete();
    approvalRequired = true;
    await goLive();
    await settleAdminCalls();
    assert.ok(sent);
    assert.equal(sent!.body.status, 'pending');
    assert.equal(sent!.body.storeId, STORE_A);
    assert.ok(sent!.headers['x-sync-signature']);
  } finally {
    globalThis.fetch = original;
    done();
  }
});

test('a failing admin call does not fail go-live', async () => {
  const done = withAdminBridge();
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string) => {
    if (String(url).includes(ADMIN_PATH)) throw new Error('connect ECONNREFUSED');
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  const log = console.error;
  console.error = () => {};
  try {
    complete();
    const res = await goLive();
    await settleAdminCalls();
    assert.equal(res.status, 200);
    assert.equal(stores[STORE_A]!.status, 'active');
  } finally {
    console.error = log;
    globalThis.fetch = original;
    done();
  }
});

test('a new store starts pending in every environment (CO-26)', () => {
  const saved = process.env.NODE_ENV;
  for (const env of ['development', 'production', undefined]) {
    if (env === undefined) delete process.env.NODE_ENV;
    else (process.env as Record<string, string>).NODE_ENV = env;
    assert.equal(newStoreStatus(), 'pending');
  }
  if (saved === undefined) delete process.env.NODE_ENV;
  else (process.env as Record<string, string>).NODE_ENV = saved;
});

// --------------------------------------------------------------------------------------------------- delivery pricing

const store = { deliveryRate: 250, freeDeliveryThreshold: 5000, cityRates: { karachi: 400, 'dera ghazi khan': 600 } };
const line = (unitPrice: number) => ({ unitPrice, qty: 1, deliveryCharge: null });

test('a city override beats the default; an unlisted or missing city pays the default; the city is matched loosely', () => {
  assert.equal(computeTotals([line(1000)], { ...store, city: 'Karachi' }).deliveryCharges, 400);
  assert.equal(computeTotals([line(1000)], { ...store, city: '  dera  ghazi khan ' }).deliveryCharges, 600);
  assert.equal(computeTotals([line(1000)], { ...store, city: 'Multan' }).deliveryCharges, 250);
  assert.equal(computeTotals([line(1000)], { ...store, city: null }).deliveryCharges, 250);
  assert.equal(computeTotals([{ ...line(1000), deliveryCharge: 100 }], { ...store, city: 'Karachi' }).deliveryCharges, 100, "a product's own charge still wins");
});

test('the free-delivery threshold is judged on the item subtotal after the discount', () => {
  const rule = { _id: 'd1', code: 'HALF', type: 'percentage', value: 50, isActive: true };
  const priced = priceCart([line(6000)], { ...store, city: 'Karachi' }, { code: 'HALF', rule }, T0);
  assert.equal(priced.totals.discount, 3000);
  assert.equal(priced.totals.deliveryCharges, 400, 'after the discount 3000 is below 5000');
  assert.equal(priceCart([line(6000)], store, null, T0).totals.deliveryCharges, 0, 'without the code 6000 is over the line');
});

test('a rate change never changes an old order: the order keeps its own delivery amount', () => {
  const order = { deliveryCharges: computeTotals([line(1000)], store).deliveryCharges };
  const later = computeTotals([line(1000)], { ...store, deliveryRate: 999 });
  assert.equal(order.deliveryCharges, 250);
  assert.equal(later.deliveryCharges, 999);
});

// --------------------------------------------------------------------------------- message overrides (SB-8, EP-07.US02.T02)

test('the WhatsApp text and the email footer are saved in the messages group, read back, and cleared with an empty string', async () => {
  const res = await save({ messages: { whatsappTemplate: 'Hi {customerName}, order {orderNumber} from {storeName}: {trackingLink}', emailFooter: 'Questions? Call 0300 1234567.' } });
  assert.equal(res.status, 200);
  const { settings } = (await res.json()) as { settings: any };
  assert.deepEqual(settings.messages, { whatsappTemplate: 'Hi {customerName}, order {orderNumber} from {storeName}: {trackingLink}', emailFooter: 'Questions? Call 0300 1234567.', abandonedCartEmail: false });
  assert.equal(stores[STORE_A]!.storefront.whatsappTemplate, 'Hi {customerName}, order {orderNumber} from {storeName}: {trackingLink}');
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'the other storefront keys are kept');

  const read = await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A));
  assert.equal(((await read.json()) as { settings: any }).settings.messages.emailFooter, 'Questions? Call 0300 1234567.');

  const cleared = await save({ messages: { whatsappTemplate: '' } });
  assert.equal(((await cleared.json()) as { settings: any }).settings.messages.whatsappTemplate, null);
  assert.equal(stores[STORE_A]!.storefront.emailFooter, 'Questions? Call 0300 1234567.', 'only the named field was cleared');
});

test('a WhatsApp text with a variable that does not exist is a 400 naming the field; so are too long and HTML', async () => {
  assert.equal(await fieldOf(await save({ messages: { whatsappTemplate: 'Hi {customerName}, your {parcelColour} is ready' } })), 'messages.whatsappTemplate');
  assert.equal(await fieldOf(await save({ messages: { whatsappTemplate: 'x'.repeat(501) } })), 'messages.whatsappTemplate');
  assert.equal(await fieldOf(await save({ messages: { whatsappTemplate: 'Hi <b>there</b>' } })), 'messages.whatsappTemplate');
  assert.equal(await fieldOf(await save({ messages: { emailFooter: 'x'.repeat(301) } })), 'messages.emailFooter');
  assert.equal(await fieldOf(await save({ messages: { emailFooter: '<script>x</script>' } })), 'messages.emailFooter');
  assert.equal((await save({ messages: { whatsappTemplate: 'x'.repeat(500), emailFooter: 'y'.repeat(300) } })).status, 200);
  assert.equal(stores[STORE_A]!.storefront.whatsappTemplate, 'x'.repeat(500));
});

test('the messages group is for the owner only: Seller B and an admin cannot change it', async () => {
  assert.equal((await save({ messages: { emailFooter: 'Hacked' } }, tokenB)).status, 403);
  assert.equal((await save({ messages: { emailFooter: 'Hacked' } }, tokenAdmin)).status, 403);
  assert.equal(stores[STORE_A]!.storefront.emailFooter, undefined);
});

// Sprint 5 EP-28.US01.T05 (D-107): the optional abandoned cart email switch, in the messages group.
test('the abandoned cart email is OFF by default: the settings answer says false and nothing is stored until the seller turns it on', async () => {
  const read = await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A));
  assert.equal(((await read.json()) as { settings: any }).settings.messages.abandonedCartEmail, false);
  assert.equal(stores[STORE_A]!.paymentSettings.abandonedCartEmail, undefined);
});

test('the switch is saved in the messages group, kept private (paymentSettings, never the public storefront object), read back, and can be turned off again', async () => {
  const on = await save({ messages: { abandonedCartEmail: true } });
  assert.equal(on.status, 200);
  assert.equal(((await on.json()) as { settings: any }).settings.messages.abandonedCartEmail, true);
  assert.equal(stores[STORE_A]!.paymentSettings.abandonedCartEmail, true);
  assert.equal('abandonedCartEmail' in stores[STORE_A]!.storefront, false, 'the public storefront object never carries it');
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'the other storefront keys are kept');

  const read = await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A));
  assert.equal(((await read.json()) as { settings: any }).settings.messages.abandonedCartEmail, true);

  const other = await save({ messages: { emailFooter: 'Questions? Call 0300 1234567.' } });
  assert.equal(other.status, 200);
  assert.equal(stores[STORE_A]!.paymentSettings.abandonedCartEmail, true, 'a change of another message field leaves the switch alone');

  const off = await save({ messages: { abandonedCartEmail: false } });
  assert.equal(((await off.json()) as { settings: any }).settings.messages.abandonedCartEmail, false);
  assert.equal(stores[STORE_A]!.paymentSettings.abandonedCartEmail, false);
});

test('SB-6 (bug 11): the moment the switch goes from off to on is recorded, only on that transition, and never shown to the seller', async () => {
  const before = Date.now();
  const on = await save({ messages: { abandonedCartEmail: true } });
  const body = (await on.json()) as { settings: any };
  const since = stores[STORE_A]!.paymentSettings.abandonedCartEmailSince as Date;
  assert.ok(since instanceof Date && since.getTime() >= before && since.getTime() <= Date.now(), 'off -> on records the moment');
  assert.equal(JSON.stringify(body).includes('abandonedCartEmailSince'), false, 'the answer holds only the switch');
  assert.deepEqual(Object.keys(body.settings.messages).sort(), ['abandonedCartEmail', 'emailFooter', 'whatsappTemplate']);

  await new Promise((resolve) => setTimeout(resolve, 5));
  await save({ messages: { abandonedCartEmail: true } });
  assert.equal((stores[STORE_A]!.paymentSettings.abandonedCartEmailSince as Date).getTime(), since.getTime(), 'saving "on" again keeps the moment');
  await save({ messages: { emailFooter: 'Questions?' } });
  assert.equal((stores[STORE_A]!.paymentSettings.abandonedCartEmailSince as Date).getTime(), since.getTime(), 'another message field leaves it alone');

  await save({ messages: { abandonedCartEmail: false } });
  assert.equal(stores[STORE_A]!.paymentSettings.abandonedCartEmail, false);
  await new Promise((resolve) => setTimeout(resolve, 5));
  await save({ messages: { abandonedCartEmail: true } });
  assert.ok((stores[STORE_A]!.paymentSettings.abandonedCartEmailSince as Date).getTime() > since.getTime(), 'on again after off: a new moment');
});

test('the switch must be a boolean, and only the owner can change it', async () => {
  assert.equal((await save({ messages: { abandonedCartEmail: 'yes' } })).status, 400);
  assert.equal((await save({ messages: { abandonedCartEmail: 1 } })).status, 400);
  assert.equal((await save({ messages: { abandonedCartEmail: true } }, tokenB)).status, 403);
  assert.equal((await save({ messages: { abandonedCartEmail: true } }, tokenAdmin)).status, 403);
  assert.equal(stores[STORE_A]!.paymentSettings.abandonedCartEmail, undefined);
});


// ---------------------------------------------------------------------------------------------------------------------
// Sprint 5 (D-107, SB-1 follow-up): COD cannot go off while card is not available

test('Sprint 5: COD cannot go off while card is not available: 422 NO_USABLE_PAYMENT_METHOD on payments, and nothing is written', async () => {
  stores[STORE_A]!.storefront.activeTheme = 'stiletto';
  const stripe = { STRIPE_SECRET_KEY: 'sk_test_stub', STRIPE_ORDER_WEBHOOK_SECRET: 'whsec_stub' };
  // Platform switch off (the default), the switch on without Stripe, and Stripe keys without the switch: card is not available in any of them.
  for (const env of [{}, { CARD_CHECKOUT_ENABLED: 'true' }, { ...stripe }, { ...stripe, CARD_CHECKOUT_ENABLED: 'false' }]) {
    await withCardEnv(env, async () => {
      for (const payments of [{ codEnabled: false, cardEnabled: true }, { codEnabled: false }]) {
        const res = await save({ payments });
        assert.equal(res.status, 422, JSON.stringify(env) + JSON.stringify(payments));
        const body = (await res.json()) as Body;
        assert.equal(body.code, 'NO_USABLE_PAYMENT_METHOD');
        assert.equal(body.field, 'payments');
        assert.match(body.errors?.[0]?.message ?? '', /Cash on delivery has to stay on/);
      }
    });
  }
  assert.deepEqual(stores[STORE_A]!.paymentSettings, {}, 'nothing was written');
  assert.equal(audits.length, 0);
});

test('Sprint 5: COD may go off when card is available, and COD only is always fine', async () => {
  stores[STORE_A]!.storefront.activeTheme = 'stiletto';
  await withCardEnv({}, async () => {
    assert.equal((await save({ payments: { codEnabled: true, cardEnabled: false } })).status, 200);
    assert.equal((await save({ payments: { codEnabled: true, cardEnabled: true } })).status, 200);
  });
  await withCardEnv(CARD_ON, async () => {
    assert.equal((await save({ payments: { codEnabled: false, cardEnabled: true } })).status, 200);
    assert.equal(stores[STORE_A]!.paymentSettings.codEnabled, false);
  });
});

test('Sprint 5: the old "keep one method on" 400 stays first, then the card-not-available 422 (Sprint 7: the fallback theme, Stiletto, takes card, so no theme rule applies)', async () => {
  await withCardEnv({}, async () => {
    const both = await save({ payments: { codEnabled: false, cardEnabled: false } });
    assert.equal(both.status, 400);
    assert.equal(await fieldOf(both), 'payments.codEnabled');
    const noCard = await save({ payments: { codEnabled: false, cardEnabled: true } });
    assert.equal(noCard.status, 422);
    assert.equal(((await noCard.json()) as Body).code, 'NO_USABLE_PAYMENT_METHOD');
  });
});

test('Sprint 5: the rule judges a payments change only: a store already without a usable method can still save its profile', async () => {
  stores[STORE_A]!.paymentSettings = { codEnabled: false, cardEnabled: true };
  stores[STORE_A]!.storefront.activeTheme = 'stiletto';
  await withCardEnv({}, async () => {
    assert.equal((await save({ profile: { city: 'Lahore' } })).status, 200);
    assert.equal((await save({ payments: { codEnabled: true } })).status, 200);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Sprint 5 EP-11.US01.T01 and US03.T01 (D-107): the 'fraud' group

const readFraudSettings = async () => ((await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any }).settings.fraud;

const THIRTY_CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Hyderabad', 'Gujranwala',
  'Sialkot', 'Sargodha', 'Bahawalpur', 'Sukkur', 'Larkana', 'Sheikhupura', 'Rahim Yar Khan', 'Jhang', 'Dera Ghazi Khan', 'Gujrat',
  'Sahiwal', 'Wah Cantt', 'Mardan', 'Kasur', 'Okara', 'Mingora', 'Nawabshah', 'Chiniot', 'Kotri', 'Kamoke',
];

test('fraud: a store that never saved the group reads mode off and no rules', async () => {
  assert.deepEqual(await readFraudSettings(), { codConfirmation: 'off', riskRules: { flagOrderValueAbove: null, flaggedCities: [], flagReturnsAtLeast: null } });
});

test('fraud: the mode and the rules are saved in paymentSettings (never in storefront), audited by group and field, and read back', async () => {
  const res = await save({
    fraud: { codConfirmation: 'flagged', riskRules: { flagOrderValueAbove: 15000, flaggedCities: ['karachi', 'Quetta'], flagReturnsAtLeast: 2 } },
  });
  assert.equal(res.status, 200);
  const settings = ((await res.json()) as { settings: any }).settings;
  assert.deepEqual(settings.fraud, {
    codConfirmation: 'flagged',
    riskRules: { flagOrderValueAbove: 15000, flaggedCities: ['Karachi', 'Quetta'], flagReturnsAtLeast: 2 },
  });
  assert.equal(stores[STORE_A]!.paymentSettings.fraud.codConfirmation, 'flagged');
  assert.equal('fraud' in stores[STORE_A]!.storefront, false, 'the public storefront reads storefront, so the rules are not kept there');
  assert.equal(JSON.stringify(stores[STORE_A]!.storefront).includes('Quetta'), false);
  assert.deepEqual(await readFraudSettings(), settings.fraud);
  assert.equal(audits.length, 1);
  assert.deepEqual(audits[0]!.details.groups, ['fraud']);
  assert.deepEqual(audits[0]!.details.fields, ['paymentSettings']);
});

test('fraud: only the fields sent change; null clears a rule; the payment switches saved before are kept', async () => {
  stores[STORE_A]!.paymentSettings = { codEnabled: true, cardEnabled: false };
  await save({ fraud: { codConfirmation: 'all', riskRules: { flagOrderValueAbove: 9000, flaggedCities: ['Lahore'], flagReturnsAtLeast: 3 } } });
  await save({ fraud: { riskRules: { flagOrderValueAbove: null } } });
  assert.deepEqual(await readFraudSettings(), {
    codConfirmation: 'all',
    riskRules: { flagOrderValueAbove: null, flaggedCities: ['Lahore'], flagReturnsAtLeast: 3 },
  });
  await save({ fraud: { codConfirmation: 'off' } });
  assert.equal((await readFraudSettings()).codConfirmation, 'off');
  assert.equal((await readFraudSettings()).riskRules.flaggedCities.length, 1, 'the rules stay while the mode is off');
  assert.equal(stores[STORE_A]!.paymentSettings.codEnabled, true);
  assert.equal(stores[STORE_A]!.paymentSettings.cardEnabled, false);
});

test('fraud: a payments save keeps the saved fraud group', async () => {
  await save({ fraud: { codConfirmation: 'flagged' } });
  await save({ payments: { codEnabled: true, cardEnabled: false } });
  assert.equal((await readFraudSettings()).codConfirmation, 'flagged');
});

test('fraud: bad values are 400 and name the field; nothing is written', async () => {
  const cases: Array<[unknown, string]> = [
    [{ codConfirmation: 'sometimes' }, 'fraud.codConfirmation'],
    [{ riskRules: { flagOrderValueAbove: 0 } }, 'fraud.riskRules.flagOrderValueAbove'],
    [{ riskRules: { flagOrderValueAbove: -5 } }, 'fraud.riskRules.flagOrderValueAbove'],
    [{ riskRules: { flagOrderValueAbove: 1500.5 } }, 'fraud.riskRules.flagOrderValueAbove'],
    [{ riskRules: { flagOrderValueAbove: '15000' } }, 'fraud.riskRules.flagOrderValueAbove'],
    [{ riskRules: { flagReturnsAtLeast: 0 } }, 'fraud.riskRules.flagReturnsAtLeast'],
    [{ riskRules: { flagReturnsAtLeast: 11 } }, 'fraud.riskRules.flagReturnsAtLeast'],
    [{ riskRules: { flagReturnsAtLeast: 2.5 } }, 'fraud.riskRules.flagReturnsAtLeast'],
    [{ riskRules: { flaggedCities: ['Atlantis'] } }, 'fraud.riskRules.flaggedCities.0'],
    [{ riskRules: { flaggedCities: ['Karachi', 'karachi'] } }, 'fraud.riskRules.flaggedCities'],
    [{ riskRules: { flaggedCities: [...THIRTY_CITIES, 'Hafizabad'] } }, 'fraud.riskRules.flaggedCities'],
    [{ banana: true }, 'banana'],
    [{ riskRules: { banana: 1 } }, 'banana'],
  ];
  for (const [fraud, field] of cases) {
    const res = await save({ fraud });
    assert.equal(res.status, 400, JSON.stringify(fraud).slice(0, 80));
    assert.equal(await fieldOf(res), field, JSON.stringify(fraud).slice(0, 80));
  }
  assert.deepEqual(stores[STORE_A]!.paymentSettings, {});
  assert.equal(audits.length, 0);
});

test('fraud: 30 cities are accepted, and so are the edges of the order value and the returns count', async () => {
  const res = await save({ fraud: { riskRules: { flaggedCities: THIRTY_CITIES, flagOrderValueAbove: 1, flagReturnsAtLeast: 10 } } });
  assert.equal(res.status, 200);
  assert.equal((await readFraudSettings()).riskRules.flaggedCities.length, 30);
});

test("fraud: Seller B cannot change Seller A's fraud settings and an admin session is refused", async () => {
  assert.equal((await save({ fraud: { codConfirmation: 'all' } }, tokenB)).status, 403);
  assert.equal((await save({ fraud: { codConfirmation: 'all' } }, tokenAdmin)).status, 403);
  assert.equal((await readFraudSettings()).codConfirmation, 'off');
});

// ---------------------------------------------------------------------------------------------------------------------
// Sprint 5 EP-13.US01.T02 (D-107): the 'returns' group (the return window)

const readReturnsSettings = async () => ((await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any }).settings.returns;

test('returns: a store that never saved the window reads 7 days', async () => {
  assert.deepEqual(await readReturnsSettings(), { returnWindowDays: 7 });
});

test('returns: the window is saved in storefront, audited by group and field, and read back; 0 means no returns, 30 is the most', async () => {
  for (const days of [14, 0, 30]) {
    const res = await save({ returns: { returnWindowDays: days } });
    assert.equal(res.status, 200, String(days));
    assert.deepEqual(((await res.json()) as { settings: any }).settings.returns, { returnWindowDays: days });
    assert.equal(stores[STORE_A]!.storefront.returnWindowDays, days);
  }
  assert.equal(audits.length, 3);
  assert.deepEqual(audits[0]!.details.groups, ['returns']);
  assert.deepEqual(audits[0]!.details.fields, ['storefront']);
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'the other storefront settings are kept');
});

test('returns: a window outside 0 to 30, a decimal or a text is 400 naming the field, and nothing is written', async () => {
  for (const returnWindowDays of [-1, 31, 7.5, '7', null]) {
    const res = await save({ returns: { returnWindowDays } });
    assert.equal(res.status, 400, String(returnWindowDays));
    assert.equal(await fieldOf(res), 'returns.returnWindowDays');
  }
  assert.equal('returnWindowDays' in stores[STORE_A]!.storefront, false);
  assert.equal((await save({ returns: { banana: 1 } })).status, 400);
  assert.equal(audits.length, 0);
});

test("returns: a stored value that is not a whole number from 0 to 30 reads as the default, and Seller B cannot change Seller A's window", async () => {
  stores[STORE_A]!.storefront.returnWindowDays = 99;
  assert.deepEqual(await readReturnsSettings(), { returnWindowDays: 7 });
  stores[STORE_A]!.storefront.returnWindowDays = 'soon';
  assert.deepEqual(await readReturnsSettings(), { returnWindowDays: 7 });
  delete stores[STORE_A]!.storefront.returnWindowDays;
  assert.equal((await save({ returns: { returnWindowDays: 3 } }, tokenB)).status, 403);
  assert.equal((await save({ returns: { returnWindowDays: 3 } }, tokenAdmin)).status, 403);
  assert.deepEqual(await readReturnsSettings(), { returnWindowDays: 7 });
});

// ------------------------------------------------------------------------------------------- Sprint 7 (S7-B6): custom domain

const readinessFull = async () =>
  (await (await readinessGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { ready: boolean; missing: string[]; items: Array<{ key: string; ok: boolean; label: string; tab: string; optional?: boolean }> };

test('S7-B6 readiness: a store with no domain has exactly the six items and no domain step', async () => {
  complete();
  const result = await readinessFull();
  assert.deepEqual(result.items.map((item) => item.key), ['profile', 'delivery', 'payment', 'payout', 'product', 'email']);
  assert.equal(result.ready, true);
});

test('S7-B6 readiness: a connected domain (pending, failed or verified) adds an OPTIONAL domain step that never blocks go-live and is never missing', async () => {
  complete();
  for (const status of ['pending', 'failed']) {
    stores[STORE_A]!.domain = 'shop.zara.pk';
    stores[STORE_A]!.customDomainStatus = status;
    const result = await readinessFull();
    const step = result.items.find((item) => item.key === 'domain');
    assert.ok(step, status);
    assert.equal(step!.ok, false);
    assert.equal(step!.optional, true);
    assert.equal(step!.tab, 'domain');
    assert.equal(result.ready, true, status + ': an unfinished domain does not block go-live');
    assert.equal(result.missing.includes('domain'), false);
    assert.equal(result.items.at(-1)!.key, 'domain', 'after the six');
  }
  stores[STORE_A]!.customDomainStatus = 'verified';
  const done = (await readinessFull()).items.find((item) => item.key === 'domain');
  assert.equal(done!.ok, true);
  assert.match(done!.label, /connected/);
  // and the go-live itself is not blocked by it
  stores[STORE_A]!.customDomainStatus = 'pending';
  assert.equal((await goLive()).status, 200);
});

test('S7-B6 the settings group "domain" saves the redirect switch (OFF by default), reads it back, and only an exact boolean is accepted', async () => {
  const before = await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A));
  assert.equal(((await before.json()) as { settings: any }).settings.domain.redirectToCustomDomain, false);
  const res = await save({ domain: { redirectToCustomDomain: true } });
  assert.equal(res.status, 200);
  assert.deepEqual(((await res.json()) as { settings: any }).settings.domain, { redirectToCustomDomain: true });
  assert.equal(stores[STORE_A]!.storefront.redirectToCustomDomain, true);
  assert.equal(stores[STORE_A]!.slug, 'zara');
  await settleRevalidations();
  assert.equal(purges.filter((url) => url.includes('/api/revalidate')).length, 1, 'the storefront is purged once');
  const off = await save({ domain: { redirectToCustomDomain: false } });
  assert.deepEqual(((await off.json()) as { settings: any }).settings.domain, { redirectToCustomDomain: false });
  for (const bad of ['true', 1, null, 'on']) {
    const refused = await save({ domain: { redirectToCustomDomain: bad } });
    assert.equal(refused.status, 400, String(bad));
    assert.equal(await fieldOf(refused), 'domain.redirectToCustomDomain');
  }
});

test('S7-B6 the domain group is strict: the host, the status and the token cannot be written through the settings save', async () => {
  for (const field of ['domain', 'customDomainStatus', 'domainToken']) {
    const res = await save({ domain: { [field]: field === 'domain' ? 'shop.zara.pk' : 'verified' } });
    assert.equal(res.status, 400, field);
    assert.equal(await fieldOf(res), field);
  }
  assert.equal(stores[STORE_A]!.domain, undefined);
  assert.equal(stores[STORE_A]!.customDomainStatus, undefined);
  const top = await save({ customDomainStatus: 'verified' });
  assert.equal(top.status, 400);
});

test('S7-B6 another seller cannot change the redirect of this store', async () => {
  const res = await save({ domain: { redirectToCustomDomain: true } }, tokenB, STORE_A);
  assert.equal(res.status, 403);
  assert.equal(stores[STORE_A]!.storefront.redirectToCustomDomain, undefined);
});

// ------------------------------------------------------------------------------------------- Sprint 7 (S7-B7): the Stiletto theme config

const readSettings = async () => ((await (await settingsGET(req(STORE_A, tokenA, undefined, 'GET'), params(STORE_A))).json()) as { settings: any }).settings;

test('S7-B7 a store that never saved a theme config reads the defaults: Stiletto itself, every section on', async () => {
  const config = (await readSettings()).themeConfig;
  assert.deepEqual(config, {
    primaryColor: '#111111', accentColor: '#633e2b', fontFamily: 'theme', heroTitle: null, heroSubtitle: null, heroImage: null, heroCtaLabel: null, heroCtaLink: null,
    announcementText: null, announcementEnabled: true, showFeatured: true, showCategories: true, showReviews: true, showBlog: true, colorMode: 'light', accentPreset: 'default',
    // S11-B9a: the phone hero picture and the About switch.
    heroImageMobile: null, showAbout: true,
  });
});

test('S7-B7 a theme config save is normalised, stored under storefront.themeConfig, read back with the defaults, audited and purges the storefront once', async () => {
  const res = await save({ themeConfig: { primaryColor: '#ABC', accentColor: ' #00FF7F ', fontFamily: 'serif', heroTitle: '  New   season ', heroCtaLink: '/collections/new', showBlog: false } });
  assert.equal(res.status, 200);
  const { settings } = (await res.json()) as { settings: any };
  assert.equal(settings.themeConfig.primaryColor, '#aabbcc');
  assert.equal(settings.themeConfig.accentColor, '#00ff7f');
  assert.equal(settings.themeConfig.heroTitle, 'New season');
  assert.equal(settings.themeConfig.showBlog, false);
  assert.equal(settings.themeConfig.showFeatured, true, 'defaults filled in');
  assert.deepEqual(stores[STORE_A]!.storefront.themeConfig, { primaryColor: '#aabbcc', accentColor: '#00ff7f', fontFamily: 'serif', heroTitle: 'New season', heroCtaLink: '/collections/new', showBlog: false });
  assert.equal(stores[STORE_A]!.slug, 'zara');
  await settleRevalidations();
  assert.equal(purges.filter((url) => url.includes('/api/revalidate')).length, 1);
  assert.equal(audits.at(-1)!.action, 'store.settings');
  assert.deepEqual(audits.at(-1)!.details.groups, ['themeConfig']);
});

test('S7-B7 a second save changes only the fields it names; null resets the whole config to the defaults', async () => {
  await save({ themeConfig: { primaryColor: '#aabbcc', heroTitle: 'One' } });
  await save({ themeConfig: { heroTitle: null, fontFamily: 'mono' } });
  assert.deepEqual(stores[STORE_A]!.storefront.themeConfig, { primaryColor: '#aabbcc', heroTitle: null, fontFamily: 'mono' });
  const reset = await save({ themeConfig: null });
  assert.equal(reset.status, 200);
  assert.equal(stores[STORE_A]!.storefront.themeConfig, null);
  assert.equal(((await reset.json()) as { settings: any }).settings.themeConfig.primaryColor, '#111111');
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'the rest of the storefront is untouched');
});

test('S7-B7 an invalid value is a 400 naming the field and NEVER reaches the database (injection attempts included)', async () => {
  const attempts: Array<[Record<string, unknown>, string]> = [
    [{ primaryColor: 'url(https://evil.test/x.png)' }, 'themeConfig.primaryColor'],
    [{ primaryColor: '#fff;background:url(x)' }, 'themeConfig.primaryColor'],
    [{ accentColor: 'expression(alert(1))' }, 'themeConfig.accentColor'],
    [{ accentColor: '#fff}body{display:none' }, 'themeConfig.accentColor'],
    [{ fontFamily: 'Arial, sans-serif' }, 'themeConfig.fontFamily'],
    [{ fontFamily: 'serif;color:red' }, 'themeConfig.fontFamily'],
    [{ heroTitle: '<script>alert(1)</script>' }, 'themeConfig.heroTitle'],
    [{ heroTitle: 'x'.repeat(81) }, 'themeConfig.heroTitle'],
    [{ heroSubtitle: 'x'.repeat(161) }, 'themeConfig.heroSubtitle'],
    [{ heroCtaLabel: '<b>x</b>' }, 'themeConfig.heroCtaLabel'],
    [{ heroCtaLink: 'javascript:alert(1)' }, 'themeConfig.heroCtaLink'],
    [{ heroCtaLink: '//evil.test' }, 'themeConfig.heroCtaLink'],
    [{ heroCtaLink: 'http://example.com' }, 'themeConfig.heroCtaLink'],
    [{ announcementText: 'a'.repeat(121) }, 'themeConfig.announcementText'],
    [{ showBlog: 'false' }, 'themeConfig.showBlog'],
    [{ heroImage: 'https://evil.test/a.png' }, 'themeConfig.heroImage'],
  ];
  let writes = 0;
  const original = StoreModel.findOneAndUpdate;
  StoreModel.findOneAndUpdate = (...args: unknown[]) => {
    writes += 1;
    return original(...args);
  };
  for (const [themeConfig, field] of attempts) {
    const res = await save({ themeConfig });
    assert.equal(res.status, 400, JSON.stringify(themeConfig));
    assert.equal(await fieldOf(res), field, JSON.stringify(themeConfig));
  }
  assert.equal(writes, 0, 'not one of them reached the database');
  assert.equal(stores[STORE_A]!.storefront.themeConfig, undefined);
});

test('S7-B7 an unknown key of the group (a style, a class, a script) is a 400 that names it', async () => {
  for (const key of ['style', 'css', 'customCss', 'className', 'html', 'fontUrl']) {
    const res = await save({ themeConfig: { primaryColor: '#fff', [key]: 'x' } });
    assert.equal(res.status, 400, key);
    assert.equal(await fieldOf(res), key);
  }
  assert.equal(stores[STORE_A]!.storefront.themeConfig, undefined);
});

test('S7-B7 the hero image must be one of the seller own images: another store file or an unknown id is a 422 THEME_CONFIG_IMAGE_INVALID and nothing is written', async () => {
  const own = await save({ themeConfig: { heroImage: LOGO } });
  assert.equal(own.status, 200);
  assert.deepEqual(((await own.json()) as { settings: any }).settings.themeConfig.heroImage, { id: LOGO, url: 'https://res.cloudinary.com/x/logo.png' });
  assert.equal(stores[STORE_A]!.storefront.themeConfig.heroImage, LOGO);
  const before = structuredClone(stores[STORE_A]!.storefront.themeConfig);
  const foreign = await save({ themeConfig: { heroImage: FOREIGN_MEDIA, heroTitle: 'Nope' } });
  assert.equal(foreign.status, 422);
  const body = (await foreign.json()) as { code?: string; field?: string };
  assert.equal(body.code, 'THEME_CONFIG_IMAGE_INVALID');
  assert.equal(body.field, 'themeConfig.heroImage');
  assert.deepEqual(stores[STORE_A]!.storefront.themeConfig, before, 'the title was not written either');
  const filters: any[] = [];
  const exists = MediaModel.exists;
  MediaModel.exists = async (filter: any) => {
    filters.push(filter);
    return exists(filter);
  };
  await save({ themeConfig: { heroImage: LOGO } });
  assert.deepEqual(filters.at(-1).resourceType, { $ne: 'video' }, 'a video cannot be the hero picture');
  assert.equal(String(filters.at(-1).store), STORE_A, 'and the picture is looked up in THIS store only');
});

test('S7-B7 isolation: another seller cannot write this store theme config, and an admin cannot either', async () => {
  const other = await save({ themeConfig: { primaryColor: '#ff0000' } }, tokenB, STORE_A);
  assert.equal(other.status, 403);
  const admin = await save({ themeConfig: { primaryColor: '#ff0000' } }, tokenAdmin, STORE_A);
  assert.equal(admin.status, 403);
  assert.equal(stores[STORE_A]!.storefront.themeConfig, undefined);
  const own = await save({ themeConfig: { primaryColor: '#00ff00' } }, tokenB, STORE_B);
  assert.equal(own.status, 200);
  assert.equal(stores[STORE_B]!.storefront.themeConfig.primaryColor, '#00ff00');
  assert.equal(stores[STORE_A]!.storefront.themeConfig, undefined, 'one store config never lands in another');
});

test('S7-B7 a stored value that is no longer valid (a hand-edited document) reads as the default for that field, never as the stored text', async () => {
  stores[STORE_A]!.storefront = { deliveryRate: 250, themeConfig: { primaryColor: 'url(x)', heroTitle: '<b>x</b>', fontFamily: 'Comic Sans', showBlog: false, heroCtaLink: 'javascript:alert(1)' } };
  const config = (await readSettings()).themeConfig;
  assert.equal(config.primaryColor, '#111111');
  assert.equal(config.heroTitle, null);
  assert.equal(config.fontFamily, 'theme');
  assert.equal(config.heroCtaLink, null);
  assert.equal(config.showBlog, false, 'a valid stored value is kept');
});

// ------------------------------------------------------------------------------------------- Sprint 8 (S8-B1, D-118): store tax

test('S8-B1 a store that never saved tax reads the defaults: off, 0%, exclusive, "Tax"', async () => {
  assert.deepEqual((await readSettings()).tax, { enabled: false, ratePercent: 0, mode: 'exclusive', label: 'Tax' });
});

test('S8-B1 a tax save is stored under storefront.tax, read back with the defaults, audited and purges the storefront once', async () => {
  const res = await save({ tax: { enabled: true, ratePercent: 17.5, mode: 'inclusive', label: '  GST  ' } });
  assert.equal(res.status, 200);
  const { settings } = (await res.json()) as { settings: any };
  assert.deepEqual(settings.tax, { enabled: true, ratePercent: 17.5, mode: 'inclusive', label: 'GST' });
  assert.deepEqual(stores[STORE_A]!.storefront.tax, { enabled: true, ratePercent: 17.5, mode: 'inclusive', label: 'GST' });
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'the rest of the storefront is untouched');
  assert.equal(stores[STORE_A]!.slug, 'zara');
  await settleRevalidations();
  assert.equal(purges.filter((url) => url.includes('/api/revalidate')).length, 1);
  assert.equal(audits.at(-1)!.action, 'store.settings');
  assert.deepEqual(audits.at(-1)!.details.groups, ['tax']);
  assert.deepEqual(audits.at(-1)!.details.fields, ['storefront']);
  assert.deepEqual((await readSettings()).tax, settings.tax);
});

test('S8-B1 a second save changes only the fields it names; turning tax off keeps the rate', async () => {
  await save({ tax: { enabled: true, ratePercent: 17, label: 'Tax' } });
  await save({ tax: { mode: 'inclusive' } });
  assert.deepEqual(stores[STORE_A]!.storefront.tax, { enabled: true, ratePercent: 17, label: 'Tax', mode: 'inclusive' });
  await save({ tax: { enabled: false } });
  assert.deepEqual((await readSettings()).tax, { enabled: false, ratePercent: 17, mode: 'inclusive', label: 'Tax' });
});

test('S8-B1 the rate accepts 0, 0.01, 17, 17.5 and 100 and nothing else', async () => {
  for (const rate of [0, 0.01, 17, 17.5, 17.55, 100]) {
    const res = await save({ tax: { enabled: true, ratePercent: rate } });
    assert.equal(res.status, 200, String(rate));
    assert.equal(stores[STORE_A]!.storefront.tax.ratePercent, rate);
  }
});

test('S8-B1 an invalid tax value is a 400 naming the field and NEVER reaches the database', async () => {
  const attempts: Array<[Record<string, unknown>, string]> = [
    [{ enabled: true, ratePercent: 17.555 }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: 0.001 }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: -1 }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: -0.01 }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: 100.01 }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: 101 }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: '17' }, 'tax.ratePercent'],
    [{ enabled: true, ratePercent: null }, 'tax.ratePercent'],
    [{ enabled: 'yes', ratePercent: 17 }, 'tax.enabled'],
    [{ enabled: true, ratePercent: 17, mode: 'both' }, 'tax.mode'],
    [{ enabled: true, ratePercent: 17, label: '<b>Tax</b>' }, 'tax.label'],
    [{ enabled: true, ratePercent: 17, label: 'x'.repeat(21) }, 'tax.label'],
    [{ enabled: true, ratePercent: 17, label: '   ' }, 'tax.label'],
    [{ enabled: true, ratePercent: 17, label: 5 }, 'tax.label'],
    // Enabled with no valid rate: the store never saved one, so turning tax on alone is refused.
    [{ enabled: true }, 'tax.ratePercent'],
  ];
  let writes = 0;
  const original = StoreModel.findOneAndUpdate;
  StoreModel.findOneAndUpdate = (...args: unknown[]) => {
    writes += 1;
    return original(...args);
  };
  for (const [tax, field] of attempts) {
    const res = await save({ tax });
    assert.equal(res.status, 400, JSON.stringify(tax));
    assert.equal(await fieldOf(res), field, JSON.stringify(tax));
  }
  assert.equal(writes, 0, 'not one of them reached the database');
  assert.equal(stores[STORE_A]!.storefront.tax, undefined);
});

test('S8-B1 an unknown key of the group is a 400 and nothing is written', async () => {
  for (const key of ['rate', 'currency', 'perLine', 'inclusive', '__proto__x']) {
    const res = await save({ tax: { enabled: true, ratePercent: 17, [key]: 5 } });
    assert.equal(res.status, 400, key);
  }
  assert.equal(stores[STORE_A]!.storefront.tax, undefined);
});

test('S8-B1 turning tax on is allowed once the store has a rate, in a later save', async () => {
  assert.equal((await save({ tax: { ratePercent: 17 } })).status, 200);
  assert.equal(stores[STORE_A]!.storefront.tax.enabled, undefined);
  assert.equal((await save({ tax: { enabled: true } })).status, 200);
  assert.deepEqual((await readSettings()).tax, { enabled: true, ratePercent: 17, mode: 'exclusive', label: 'Tax' });
  // ...and the rate cannot be taken away while tax is on: no group value can make an enabled store without a rate.
  assert.equal((await save({ tax: { ratePercent: null } })).status, 400);
});

test('S8-B1 the save is a compare-and-set on the store revision: a change made in another tab is a 409 and nothing is written', async () => {
  const original = StoreModel.findOneAndUpdate;
  StoreModel.findOneAndUpdate = (filter: any, update: any, options: any) => {
    stores[STORE_A]!.updatedAt = new Date(T0.getTime() + 5000);
    return original(filter, update, options);
  };
  const res = await save({ tax: { enabled: true, ratePercent: 17 } });
  assert.equal(res.status, 409);
  assert.equal(stores[STORE_A]!.storefront.tax, undefined);
});

test('S8-B1 isolation: another seller cannot write this store tax, and an admin cannot either', async () => {
  const other = await save({ tax: { enabled: true, ratePercent: 17 } }, tokenB, STORE_A);
  assert.equal(other.status, 403);
  const admin = await save({ tax: { enabled: true, ratePercent: 17 } }, tokenAdmin, STORE_A);
  assert.equal(admin.status, 403);
  assert.equal(stores[STORE_A]!.storefront.tax, undefined);
  const own = await save({ tax: { enabled: true, ratePercent: 5 } }, tokenB, STORE_B);
  assert.equal(own.status, 200);
  assert.equal(stores[STORE_B]!.storefront.tax.ratePercent, 5);
  assert.equal(stores[STORE_A]!.storefront.tax, undefined, 'one store tax never lands in another');
});

test('S8-B1 a stored tax that is no longer valid (a hand-edited document) reads as off and as the defaults, never as the stored value', async () => {
  stores[STORE_A]!.storefront = { deliveryRate: 250, tax: { enabled: true, ratePercent: 'lots', mode: 'weird', label: '<b>x</b>' } };
  assert.deepEqual((await readSettings()).tax, { enabled: false, ratePercent: 0, mode: 'exclusive', label: 'Tax' });
  stores[STORE_A]!.storefront = { tax: { enabled: true, ratePercent: 17.555 } };
  assert.equal((await readSettings()).tax.enabled, false, 'three decimals is not a rate');
  stores[STORE_A]!.storefront = { tax: { enabled: true, ratePercent: 17, mode: 'inclusive' } };
  assert.deepEqual((await readSettings()).tax, { enabled: true, ratePercent: 17, mode: 'inclusive', label: 'Tax' });
});

// ------------------------------------------------------------------------------------------- S11-B9a (D-130): storefront content and the phone hero

const NO_CONTENT = { tagline: null, favicon: null, aboutTitle: null, aboutText: null, aboutImage: null, openingHours: null, footerNote: null };

test('S11-B9a a store that never saved any content reads empty fields; a save is trimmed, merged, audited and purges once', async () => {
  assert.deepEqual((await readSettings()).content, NO_CONTENT);
  const res = await save({ content: { tagline: '  Lawn   from Lahore ', openingHours: 'Mon to Sat, 11am to 8pm' } });
  assert.equal(res.status, 200);
  assert.deepEqual(stores[STORE_A]!.storefront.content, { tagline: 'Lawn from Lahore', openingHours: 'Mon to Sat, 11am to 8pm' });
  assert.equal(stores[STORE_A]!.storefront.deliveryRate, 250, 'the rest of the storefront stays');
  await settleRevalidations();
  assert.equal(purges.filter((url) => url.includes('/api/revalidate')).length, 1);
  assert.deepEqual(audits.at(-1)!.details.groups, ['content']);

  assert.equal((await save({ content: { aboutText: 'Line one\nLine two', tagline: '' } })).status, 200);
  const content = (await readSettings()).content;
  assert.equal(content.aboutText, 'Line one\nLine two');
  assert.equal(content.tagline, null, 'an empty text clears');
  assert.equal(content.openingHours, 'Mon to Sat, 11am to 8pm', 'a field not sent stays');
});

test('S11-B9a markup, an over-long text and an unknown field are a 400 naming the field, and nothing is written', async () => {
  for (const [content, field] of [
    [{ tagline: '<b>Sale</b>' }, 'content.tagline'],
    [{ aboutText: 'x'.repeat(2001) }, 'content.aboutText'],
    [{ footerNote: 'x'.repeat(201) }, 'content.footerNote'],
    [{ aboutImage: 'https://evil.test/a.png' }, 'content.aboutImage'],
  ] as const) {
    const res = await save({ content });
    assert.equal(res.status, 400, field);
    assert.equal(await fieldOf(res), field);
  }
  assert.equal((await save({ content: { css: 'body{}' } })).status, 400);
  assert.equal(stores[STORE_A]!.storefront.content, undefined);
});

test('S11-B9a content pictures and the phone hero must be the store own images, and the browser icon a large square PNG or WebP', async () => {
  for (const [body, field] of [
    [{ content: { aboutImage: FOREIGN_MEDIA } }, 'content.aboutImage'],
    [{ content: { favicon: FOREIGN_MEDIA } }, 'content.favicon'],
    [{ themeConfig: { heroImageMobile: FOREIGN_MEDIA } }, 'themeConfig.heroImageMobile'],
  ] as const) {
    const res = await save(body);
    assert.equal(res.status, 422, field);
    assert.equal(await fieldOf(res), field);
  }
  const found = MediaModel.findOne;
  for (const picture of [{ mimeType: 'image/jpeg', width: 512, height: 512 }, { mimeType: 'image/png', width: 512, height: 400 }, { mimeType: 'image/png', width: 120, height: 120 }, { mimeType: 'image/png' }]) {
    MediaModel.findOne = () => chain(() => picture);
    const res = await save({ content: { favicon: LOGO } });
    assert.equal(res.status, 422, JSON.stringify(picture));
    assert.equal(await fieldOf(res), 'content.favicon');
  }
  assert.equal(stores[STORE_A]!.storefront.content, undefined);
  MediaModel.findOne = () => chain(() => ({ mimeType: 'image/png', width: 512, height: 512, url: 'https://res.cloudinary.com/x/icon.png' }));
  assert.equal((await save({ content: { favicon: LOGO, aboutImage: LOGO }, themeConfig: { heroImageMobile: LOGO, showAbout: false } })).status, 200);
  const settings = await readSettings();
  assert.deepEqual(settings.content.favicon, { id: LOGO, url: 'https://res.cloudinary.com/x/icon.png' });
  assert.equal(settings.themeConfig.heroImageMobile.id, LOGO);
  assert.equal(settings.themeConfig.showAbout, false);
  MediaModel.findOne = found;
});

test('S11-B9a a stored content value that breaks its rule reads as not set', async () => {
  stores[STORE_A]!.storefront = { content: { tagline: '<script>x</script>', footerNote: 'Since 2019', aboutImage: 'nope', openingHours: 7 } };
  assert.deepEqual((await readSettings()).content, { ...NO_CONTENT, footerNote: 'Since 2019' });
});
