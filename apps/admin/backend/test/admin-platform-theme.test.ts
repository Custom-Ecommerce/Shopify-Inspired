import { afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { PlatformSettingsModel, User, signSession } from '@/lib/workspace';
import { ADMIN_AUDIENCE } from '@/lib/admin-auth';
import { THEME_NOT_RECORDED, nextTheme, parseThemeUpdate, readStoredTheme, themeSteps } from '@/lib/admin-platform-theme';

// Sprint 15a: the platform theme route. Models and the audit write are stubbed; no database.

const SECRET = 'x'.repeat(40);
const ADMIN = '65a000000000000000000001';
const SETTINGS_ID = '65a0000000000000000000e1';
const SettingsModel = PlatformSettingsModel as any;
const UserModel = User as any;

let route: { GET: (r: Request) => Promise<Response>; PUT: (r: Request) => Promise<Response> };
let doc: Record<string, any> | null;
let level: string | undefined;
let audits: any[];
let auditFails: boolean;
let updates: any[];
let restore: () => void = () => {};

before(async () => {
  process.env.ADMIN_AUTH_SECRET = SECRET;
  process.env.MONGODB_URI = 'mongodb://stub.invalid/admin';
  route = await import('../src/app/api/admin/platform-theme/route');
});

const chain = (value: () => unknown): any => {
  const q: any = { select: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  doc = { _id: SETTINGS_ID, globalType: 'platformSettings', defaultCommissionRate: 4 };
  level = 'owner';
  audits = [];
  auditFails = false;
  updates = [];
  const saved = { connect: (mongoose as any).connect, user: UserModel.findById, one: SettingsModel.findOne, update: SettingsModel.findOneAndUpdate, updateOne: SettingsModel.updateOne, audit: themeSteps.audit };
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
  SettingsModel.updateOne = async (_filter: any, update: any) => {
    if (update.$unset) delete doc!.platform;
    else doc = { ...doc, ...update.$set };
    return { matchedCount: 1 };
  };
  themeSteps.audit = (async (...args: any[]) => {
    if (auditFails) throw new Error('audit down');
    audits.push(args);
    return { id: 'a1' };
  }) as typeof themeSteps.audit;
  restore = () => {
    (mongoose as any).connect = saved.connect;
    UserModel.findById = saved.user;
    Object.assign(SettingsModel, { findOne: saved.one, findOneAndUpdate: saved.update, updateOne: saved.updateOne });
    themeSteps.audit = saved.audit;
  };
});

afterEach(() => restore());

async function send(method: 'GET' | 'PUT', payload?: unknown, bearer = true): Promise<Response> {
  const headers: Record<string, string> = {};
  if (bearer) headers.authorization = 'Bearer ' + (await signSession({ sub: ADMIN, role: 'admin' }, SECRET, ADMIN_AUDIENCE));
  if (payload !== undefined) headers['content-type'] = 'application/json';
  const request = new Request('http://admin.test/api/admin/platform-theme', { method, headers, body: payload === undefined ? undefined : typeof payload === 'string' ? payload : JSON.stringify(payload) });
  return route[method](request);
}

test('nothing saved yet: the default theme, marked as default', async () => {
  const view = await (await send('GET')).json();
  assert.equal(view.theme, 'amber-minimal');
  assert.equal(view.isDefault, true);
  assert.equal(view.canEdit, true);
});

test('only the owner level may save (settings.appearance.write); operations may read', async () => {
  assert.equal((await send('GET', undefined, false)).status, 401);
  for (const other of ['finance', 'customer_support']) {
    level = other;
    assert.equal((await send('PUT', { theme: 'caffeine' })).status, 403, other);
  }
  level = 'operations';
  const read = await (await send('GET')).json();
  assert.equal(read.canEdit, false);
  assert.equal((await send('PUT', { theme: 'caffeine' })).status, 403);
  assert.equal(updates.length, 0);
});

test('a saved theme is stored under platform.theme, audited, and read back', async () => {
  const response = await send('PUT', { theme: 'caffeine', reason: 'brand refresh' });
  assert.equal(response.status, 200);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].update.$set.platform.theme, 'caffeine');
  assert.equal(updates[0].update.$set.platform.updatedBy, ADMIN);
  assert.equal(audits.length, 1);
  assert.equal(audits[0][0], 'platform_theme.update');
  assert.deepEqual(audits[0][4], { reason: 'brand refresh', before: 'amber-minimal', after: 'caffeine' });
  const view = await (await send('GET')).json();
  assert.equal(view.theme, 'caffeine');
  assert.equal(view.isDefault, false);
  assert.equal(view.updatedBy, 'Olive');
});

test('a theme that is not on the whitelist is 422 and nothing is written', async () => {
  for (const theme of ['stiletto', 'AMBER-MINIMAL', '', 7, null, { $ne: 1 }]) {
    const response = await send('PUT', { theme });
    assert.equal(response.status, 422, JSON.stringify(theme));
    assert.equal((await response.json()).issues[0].path, 'theme');
  }
  assert.equal((await send('PUT', '{not json')).status, 400);
  assert.equal(updates.length, 0);
  assert.equal(audits.length, 0);
});

test('saving the same theme again writes nothing', async () => {
  await send('PUT', { theme: 'claude' });
  await send('PUT', { theme: 'claude' });
  assert.equal(updates.length, 1);
  assert.equal(audits.length, 1);
});

test('if the audit entry cannot be written, the theme is put back and the call fails', async () => {
  auditFails = true;
  const response = await send('PUT', { theme: 'candyland' });
  assert.equal(response.status, 500);
  assert.equal((await response.json()).error, THEME_NOT_RECORDED);
  assert.equal(doc!.platform, undefined);
});

test('parse, read and next are plain functions: a stored value off the whitelist reads as the default', () => {
  assert.deepEqual(readStoredTheme({ theme: 'gone-theme' }).theme, 'amber-minimal');
  assert.equal(readStoredTheme(undefined).isDefault, true);
  assert.equal(readStoredTheme({ theme: 'claude', updatedBy: 'not-an-id' }).updatedBy, null);
  assert.equal(parseThemeUpdate({ theme: 'claude', reason: '  hi  ' }).ok, true);
  assert.equal(parseThemeUpdate({ theme: 'claude', reason: 'x'.repeat(301) }).ok, false);
  assert.deepEqual(nextTheme('claude', ADMIN, new Date('2026-12-06T00:00:00Z')), { theme: 'claude', updatedBy: ADMIN, updatedAt: '2026-12-06T00:00:00.000Z' });
});
