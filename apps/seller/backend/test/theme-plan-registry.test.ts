import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { Media, signSession, Store, User } from '@/lib/services';
import { SELLER_AUDIENCE } from '@/lib/accounts';
import { setPlanLoader } from '../src/lib/plan';
import { findMediaUsage, listMediaFeatures } from '../src/lib/media-usage';
import { toStorefrontStoreDto } from '../src/lib/storefront/store-dto';

// S7-B7 (D-115), S11-B1: every theme on every plan (the premium gate is removed), the media registry entry of the theme config and the public record.
// Models are stubbed in memory. No database.

const SECRET = 'x'.repeat(40);
const USER = '65a000000000000000000001';
const STORE = '65a000000000000000000011';
const HERO = '65a0000000000000000c0001';
const OTHER_STORE = '65a000000000000000000012';

const StoreModel = Store as any;
const MediaModel = Media as any;
const UserModel = User as any;
let restore: () => void;
let token = '';
let themesGET: (r: NextRequest) => Promise<Response>;

before(async () => {
  process.env.SELLER_AUTH_SECRET = SECRET;
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  token = await signSession({ sub: USER, role: 'seller' }, SECRET, SELLER_AUDIENCE);
  themesGET = (await import('../src/app/api/themes/route')).GET;
});

beforeEach(() => {
  const saved = { connect: (mongoose as any).connect, findOne: StoreModel.findOne, mediaFindOne: MediaModel.findOne, userFindById: UserModel.findById };
  (mongoose as any).connect = async () => mongoose;
  const q: any = { select: () => q, lean: async () => ({ emailVerifiedAt: new Date() }) };
  UserModel.findById = () => q;
  restore = () => {
    (mongoose as any).connect = saved.connect;
    StoreModel.findOne = saved.findOne;
    MediaModel.findOne = saved.mediaFindOne;
    UserModel.findById = saved.userFindById;
    setPlanLoader(null);
  };
});
afterEach(() => restore());

// ------------------------------------------------------------------------------------------------------- all themes on all plans

test('S11-B1: the premium theme gate is gone (no theme-plan module, no plan check helper)', async () => {
  const { existsSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  assert.equal(existsSync(fileURLToPath(new URL('../src/lib/theme-plan.ts', import.meta.url))), false);
  const plan = (await import('../src/lib/plan')) as Record<string, unknown>;
  assert.equal(plan.planAllowsPremiumThemes, undefined);
});

test('S11-B1: GET /api/themes on the Free plan lists every theme a seller can choose with no premium or locked flag, and never reads the plan', async () => {
  setPlanLoader(async () => {
    throw new Error('the theme list must not read the plan');
  });
  const res = await themesGET(new NextRequest('http://seller.test/api/themes', { headers: { authorization: 'Bearer ' + token } }));
  assert.equal(res.status, 200);
  const { themes } = (await res.json()) as { themes: Array<Record<string, unknown>> };
  // S11-B9d1: all four themes are connected.
  assert.deepEqual(themes.map((theme) => theme.slug), ['stiletto', 'milli', 'rang', 'noor']);
  for (const theme of themes) {
    assert.equal('premium' in theme, false, String(theme.slug));
    assert.equal('locked' in theme, false, String(theme.slug));
  }
});

// ------------------------------------------------------------------------------------------------------- the media registry

test('the theme config is a registered media feature: a hero picture in use is reported, one that is not is free, and another store is never touched', async () => {
  const feature = listMediaFeatures().find((entry) => entry.key === 'themeConfig');
  assert.ok(feature, 'registered by importing media-usage');
  assert.match(feature!.label, /Theme/);
  const asked: any[] = [];
  StoreModel.findOne = (filter: any) => {
    asked.push(filter);
    const uses = String(filter._id) === STORE && filter['storefront.themeConfig.heroImage'] === HERO;
    return { select: () => ({ lean: async () => (uses ? { storefront: { themeConfig: { heroImage: HERO } } } : null) }) };
  };
  assert.deepEqual(await feature!.find(STORE, HERO), { count: 1, items: [{ id: 'heroImage', title: 'Home page hero picture' }] });
  assert.deepEqual(await feature!.find(STORE, '65a0000000000000000c0002'), { count: 0, items: [] }, 'a picture the config does not hold is free');
  assert.deepEqual(await feature!.find(OTHER_STORE, HERO), { count: 0, items: [] }, 'the question is always for one store');
  assert.ok(asked.every((filter) => 'storefront.themeConfig.heroImage' in filter && '_id' in filter));
});

test('findMediaUsage includes the theme config, so the delete route (which asks the registry) refuses a hero picture in use', async () => {
  const feature = listMediaFeatures().find((entry) => entry.key === 'themeConfig')!;
  assert.ok(feature);
  const { registerMediaFeature, unregisterMediaFeature, listMediaFeatures: list } = await import('../src/lib/media-usage');
  const others = list().filter((entry) => entry.key !== 'themeConfig');
  for (const other of others) unregisterMediaFeature(other.key);
  try {
    StoreModel.findOne = () => ({ select: () => ({ lean: async () => ({ storefront: { themeConfig: { heroImage: HERO } } }) }) });
    const usage = await findMediaUsage(STORE, HERO);
    assert.equal(usage.inUse, true);
    assert.deepEqual(usage.features.map((entry) => entry.key), ['themeConfig']);
    assert.equal(usage.total, 1);
  } finally {
    for (const other of others) registerMediaFeature(other);
  }
});

// ------------------------------------------------------------------------------------------------------- the public record

test('the public record carries the validated config with the defaults filled in, the hero as a URL of the store own media, and never the media id', async () => {
  MediaModel.findOne = (filter: any) => ({ select: () => ({ lean: async () => (String(filter._id) === HERO && String(filter.store) === STORE ? { url: 'https://res.cloudinary.com/x/hero.png' } : null) }) });
  const none = await toStorefrontStoreDto({ _id: STORE, slug: 'zara', name: 'Zara' });
  assert.deepEqual(none.themeConfig, {
    primaryColor: '#111111', accentColor: '#633e2b', fontFamily: 'theme', heroTitle: null, heroSubtitle: null, heroImageUrl: null, heroCtaLabel: null, heroCtaLink: null,
    announcementText: null, announcementEnabled: true, showFeatured: true, showCategories: true, showReviews: true, showBlog: true, colorMode: 'light', accentPreset: 'default',
    // S11-B9a: the phone hero picture and the About switch.
    heroImageMobileUrl: null, showAbout: true,
  });
  const set = await toStorefrontStoreDto({ _id: STORE, slug: 'zara', name: 'Zara', storefront: { themeConfig: { primaryColor: '#abc', heroTitle: 'Eid', heroImage: HERO, showBlog: false } } });
  assert.equal(set.themeConfig!.primaryColor, '#aabbcc');
  assert.equal(set.themeConfig!.heroTitle, 'Eid');
  assert.equal(set.themeConfig!.heroImageUrl, 'https://res.cloudinary.com/x/hero.png');
  assert.equal(set.themeConfig!.showBlog, false);
  assert.equal(JSON.stringify(set.themeConfig).includes(HERO), false, 'the media id stays on the seller side');
  // The same media id in another store gives no picture (media is looked up in the store itself).
  const foreign = await toStorefrontStoreDto({ _id: OTHER_STORE, slug: 'other', name: 'Other', storefront: { themeConfig: { heroImage: HERO } } });
  assert.equal(foreign.themeConfig!.heroImageUrl, null);
});

test('a stored config that fails its rules never reaches the public record: the default of that field is sent', async () => {
  const dto = await toStorefrontStoreDto({
    _id: STORE, slug: 'zara', name: 'Zara',
    storefront: { themeConfig: { primaryColor: 'url(https://evil.test)', accentColor: '#fff;x', fontFamily: 'Comic Sans', heroTitle: '<script>x</script>', heroCtaLink: 'javascript:alert(1)', announcementText: '<b>hi</b>' } },
  });
  assert.equal(dto.themeConfig!.primaryColor, '#111111');
  assert.equal(dto.themeConfig!.accentColor, '#633e2b');
  assert.equal(dto.themeConfig!.fontFamily, 'theme');
  assert.equal(dto.themeConfig!.heroTitle, null);
  assert.equal(dto.themeConfig!.heroCtaLink, null);
  assert.equal(dto.themeConfig!.announcementText, null);
});

test('S11-B9a the public record sends content and a return window only when the seller saved them', async () => {
  MediaModel.findOne = (filter: any) => ({ select: () => ({ lean: async () => (String(filter._id) === HERO && String(filter.store) === STORE ? { url: 'https://res.cloudinary.com/x/hero.png' } : null) }) });
  const none = await toStorefrontStoreDto({ _id: STORE, slug: 'zara', name: 'Zara' });
  assert.equal('content' in none, false);
  assert.equal('returnWindowDays' in none.commerce, false, 'the built-in default window is never claimed');
  assert.equal(none.commerce.freeDeliveryThreshold, null, 'no free-delivery limit is invented');

  const set = await toStorefrontStoreDto({
    _id: STORE,
    slug: 'zara',
    name: 'Zara',
    storefront: { returnWindowDays: 14, content: { tagline: 'From Lahore', aboutImage: HERO, footerNote: '<b>x</b>' }, themeConfig: { heroImageMobile: HERO } },
  });
  assert.equal(set.commerce.returnWindowDays, 14);
  assert.deepEqual(set.content, { tagline: 'From Lahore', faviconUrl: null, aboutTitle: null, aboutText: null, aboutImageUrl: 'https://res.cloudinary.com/x/hero.png', openingHours: null, footerNote: null });
  assert.equal(set.themeConfig!.heroImageMobileUrl, 'https://res.cloudinary.com/x/hero.png');
  assert.equal(JSON.stringify(set).includes(HERO), false, 'media ids stay on the seller side');
  assert.equal('returnWindowDays' in (await toStorefrontStoreDto({ _id: STORE, slug: 'zara', name: 'Zara', storefront: { returnWindowDays: 0 } })).commerce, false);
});
