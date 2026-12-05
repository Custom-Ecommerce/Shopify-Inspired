import { afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { PlatformSettingsModel, Store, SubscriptionPlanModel, User, signSession } from '@/lib/workspace';
import { ADMIN_AUDIENCE } from '@/lib/admin-auth';
import { BANNER_CONFLICT_MESSAGE, BANNER_NOT_RECORDED, bannerFilter, bannerRevert, bannerSteps } from '@/lib/admin-banner';

// S11-B9c (D-132): the platform banner route. Models, the audit write and the signed seller call are stubbed; no database.

const SECRET = 'x'.repeat(40);
const ADMIN = '65a000000000000000000001';
const SETTINGS_ID = '65a0000000000000000000e1';
const SELLER_A = '65a0000000000000000000a1';
const SELLER_B = '65a0000000000000000000b2';

const SettingsModel = PlatformSettingsModel as any;
const StoreModel = Store as any;
const PlanModel = SubscriptionPlanModel as any;
const UserModel = User as any;

let route: { GET: (r: Request) => Promise<Response>; PUT: (r: Request) => Promise<Response> };
let doc: Record<string, any> | null;
let level: string | undefined;
let audits: any[];
let auditFails: boolean;
let sellerCallFails: boolean;
let updates: Array<{ filter: any; update: any }>;
let reverts: Array<{ filter: any; update: any }>;
let restore: () => void = () => {};

before(async () => {
  process.env.ADMIN_AUTH_SECRET = SECRET;
  process.env.MONGODB_URI = 'mongodb://stub.invalid/admin';
  route = await import('../src/app/api/admin/storefront-banner/route');
});

const chain = (value: () => unknown): any => {
  const q: any = { select: () => q, sort: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  doc = { _id: SETTINGS_ID, globalType: 'platformSettings', defaultCommissionRate: 4 };
  level = 'owner';
  audits = [];
  auditFails = false;
  sellerCallFails = false;
  updates = [];
  reverts = [];
  const saved = {
    connect: (mongoose as any).connect,
    user: UserModel.findById,
    one: SettingsModel.findOne,
    update: SettingsModel.findOneAndUpdate,
    updateOne: SettingsModel.updateOne,
    stores: StoreModel.find,
    plans: PlanModel.find,
    audit: bannerSteps.audit,
    sellers: bannerSteps.sellerPlans,
  };
  (mongoose as any).connect = async () => mongoose;
  UserModel.findById = () => chain(() => ({ role: 'admin', adminLevel: level, name: 'Olive', email: 'o@x.test' }));
  SettingsModel.findOne = () => chain(() => (doc === null ? null : { ...doc }));
  SettingsModel.findOneAndUpdate = (filter: any, update: any) => {
    updates.push({ filter, update });
    return chain(() => {
      doc = { ...doc, ...update.$set };
      return { ...doc };
    });
  };
  SettingsModel.updateOne = async (filter: any, update: any) => {
    reverts.push({ filter, update });
    if (update.$unset) delete doc!.storefrontBanner;
    else doc = { ...doc, ...update.$set };
    return { matchedCount: 1 };
  };
  StoreModel.find = () => chain(() => [{ owner: SELLER_A }, { owner: SELLER_A }, { owner: SELLER_B }, {}]);
  PlanModel.find = () => chain(() => [{ key: 'free', name: 'Free' }, { key: 'pro', name: 'Pro' }]);
  bannerSteps.audit = (async (...args: any[]) => {
    if (auditFails) throw new Error('audit down');
    audits.push(args);
    return { id: 'a1' };
  }) as typeof bannerSteps.audit;
  bannerSteps.sellerPlans = (async () => {
    if (sellerCallFails) throw new Error('seller down');
    return { plans: [{ sellerId: SELLER_A, plan: { key: 'pro', name: 'Pro' } }, { sellerId: SELLER_B, plan: { key: 'free', name: 'Free' } }] };
  }) as unknown as typeof bannerSteps.sellerPlans;
  restore = () => {
    (mongoose as any).connect = saved.connect;
    UserModel.findById = saved.user;
    Object.assign(SettingsModel, { findOne: saved.one, findOneAndUpdate: saved.update, updateOne: saved.updateOne });
    StoreModel.find = saved.stores;
    PlanModel.find = saved.plans;
    bannerSteps.audit = saved.audit;
    bannerSteps.sellerPlans = saved.sellers;
  };
});

afterEach(() => restore());

const body = (change: Record<string, unknown> = {}) => ({
  enabled: true,
  textEn: 'Hello sellers',
  textUr: null,
  linkUrl: null,
  buttonEn: null,
  buttonUr: null,
  style: 'info',
  scroll: false,
  startsAt: null,
  endsAt: null,
  audience: { mode: 'all', planKeys: [] },
  dismissible: true,
  revision: 0,
  reason: 'launch',
  ...change,
});

async function send(method: 'GET' | 'PUT', payload?: unknown, bearer = true): Promise<Response> {
  const headers: Record<string, string> = {};
  if (bearer) headers.authorization = 'Bearer ' + (await signSession({ sub: ADMIN, role: 'admin' }, SECRET, ADMIN_AUDIENCE));
  if (payload !== undefined) headers['content-type'] = 'application/json';
  const request = new Request('http://admin.test/api/admin/storefront-banner', { method, headers, body: payload === undefined ? undefined : typeof payload === 'string' ? payload : JSON.stringify(payload) });
  return route[method](request);
}

test('a platform that never saved a banner reads as off, with the number of live stores by plan', async () => {
  const response = await send('GET');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const view = await response.json();
  assert.equal(view.banner.enabled, false);
  assert.equal(view.banner.version, 0);
  assert.equal(view.banner.revision, 0);
  assert.equal(view.state, 'off');
  assert.deepEqual(view.reach, { stores: 4, byPlan: { pro: 2, free: 1 } });
  assert.deepEqual(view.plans.map((plan: { key: string }) => plan.key), ['free', 'pro']);
  assert.equal(view.canEdit, true);
});

test('the store count survives the seller backend being down', async () => {
  sellerCallFails = true;
  const view = await (await send('GET')).json();
  assert.deepEqual(view.reach, { stores: 4, byPlan: null });
});

test('no session is 401; finance has no access; operations may read and not change', async () => {
  assert.equal((await send('GET', undefined, false)).status, 401);
  level = 'finance';
  assert.equal((await send('GET')).status, 403);
  assert.equal((await send('PUT', body())).status, 403);
  level = 'customer_support';
  assert.equal((await send('GET')).status, 403);
  level = 'operations';
  const read = await send('GET');
  assert.equal(read.status, 200);
  assert.equal((await read.json()).canEdit, false);
  assert.equal((await send('PUT', body())).status, 403);
  assert.equal(updates.length, 0);
  assert.equal(audits.length, 0);
});

test('an owner saves: conditional on the revision, counters up by one, who and why audited with before and after', async () => {
  const response = await send('PUT', body());
  assert.equal(response.status, 200);
  const view = await response.json();
  assert.equal(view.banner.version, 1);
  assert.equal(view.banner.revision, 1);
  assert.equal(view.state, 'live');
  assert.deepEqual(updates[0]!.filter, bannerFilter(SETTINGS_ID, 0));
  assert.deepEqual(Object.keys(updates[0]!.update), ['$set']);
  assert.deepEqual(Object.keys(updates[0]!.update.$set), ['storefrontBanner'], 'no other setting and no settings revision is touched');
  assert.equal(updates[0]!.update.$set.storefrontBanner.updatedBy, ADMIN);
  assert.equal('reason' in updates[0]!.update.$set.storefrontBanner, false);
  const [action, entity, id, actor, details] = audits[0]!;
  assert.deepEqual([action, entity, id, actor], ['platform_banner.update', 'platformSettings', SETTINGS_ID, ADMIN]);
  assert.equal(details.reason, 'launch');
  assert.equal(details.before.enabled, false);
  assert.equal(details.after.textEn, 'Hello sellers');
  assert.ok(details.changed.includes('enabled'));
});

test('saving the same banner again changes nothing: no write, no audit, the version stays', async () => {
  await send('PUT', body());
  const again = await send('PUT', body({ revision: 1 }));
  assert.equal(again.status, 200);
  assert.equal((await again.json()).banner.version, 1);
  assert.equal(updates.length, 1);
  assert.equal(audits.length, 1);
});

test('the version rises only when what a shopper sees changes; every save raises the revision', async () => {
  await send('PUT', body());
  const quiet = [{ enabled: false }, { enabled: true }, { endsAt: '2999-01-01T00:00:00.000Z' }, { audience: { mode: 'plans', planKeys: ['pro'] } }, { dismissible: false }];
  let state: Record<string, unknown> = {};
  let revision = 1;
  for (const change of quiet) {
    state = { ...state, ...change };
    const view = await (await send('PUT', body({ ...state, revision }))).json();
    revision += 1;
    assert.deepEqual([view.banner.version, view.banner.revision], [1, revision], JSON.stringify(change));
  }
  const seen = [{ textEn: 'New words' }, { textUr: 'نیا' }, { linkUrl: '/products', buttonEn: 'Go' }, { style: 'promo' }, { scroll: true }];
  let version = 1;
  for (const change of seen) {
    state = { ...state, ...change };
    const view = await (await send('PUT', body({ ...state, revision }))).json();
    revision += 1;
    version += 1;
    assert.deepEqual([view.banner.version, view.banner.revision], [version, revision], JSON.stringify(change));
  }
});

test('a stale revision is 409 and nothing is written', async () => {
  await send('PUT', body());
  const stale = await send('PUT', body({ textEn: 'Other' }));
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).error, BANNER_CONFLICT_MESSAGE);
  assert.equal(updates.length, 1);
});

test('bad input: no reason is 400, a bad field or an unknown plan is 422, nothing written', async () => {
  assert.equal((await send('PUT', body({ reason: '' }))).status, 400);
  assert.equal((await send('PUT', 'not json')).status, 400);
  for (const change of [{ textEn: '' }, { linkUrl: 'http://x.test', buttonEn: 'Go' }, { textEn: '<i>' }, { audience: { mode: 'plans', planKeys: ['gold'] } }, { surprise: 1 }]) {
    assert.equal((await send('PUT', body(change))).status, 422, JSON.stringify(change));
  }
  assert.equal(updates.length, 0);
  assert.equal(audits.length, 0);
});

test('when the audit entry cannot be written the banner is put back', async () => {
  auditFails = true;
  const response = await send('PUT', body());
  assert.equal(response.status, 500);
  assert.equal((await response.json()).error, BANNER_NOT_RECORDED);
  assert.deepEqual(reverts[0], { filter: bannerFilter(SETTINGS_ID, 1), update: bannerRevert(undefined) });
  assert.equal(doc!.storefrontBanner, undefined);
});

test('no platform settings document is a 404; none is created', async () => {
  doc = null;
  assert.equal((await send('GET')).status, 404);
  assert.equal((await send('PUT', body())).status, 404);
  assert.equal(updates.length, 0);
});
