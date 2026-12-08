import { afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { PlatformSettingsModel, User, assertCan, signSession } from '@/lib/workspace';
import { ADMIN_AUDIENCE } from '@/lib/admin-auth';
import { FONT_NOT_RECORDED, FONT_NOT_UNDONE, fontSteps, nextFont, parseFontUpdate, readStoredFont } from '@/lib/admin-platform-font';

// Sprint 15 phase 5: the platform font route. Models and the audit write are stubbed; no database.

const SECRET = 'x'.repeat(40);
const ADMIN = '65a000000000000000000001';
const SETTINGS_ID = '65a0000000000000000000e1';
const SettingsModel = PlatformSettingsModel as any;
const UserModel = User as any;

let route: { GET: (r: Request) => Promise<Response>; PUT: (r: Request) => Promise<Response> };
let doc: Record<string, any> | null;
let level: string;
let audits: any[];
let auditFails: boolean;
let revertFails: boolean;
let updates: any[];
let restore: () => void = () => {};

before(async () => {
  process.env.ADMIN_AUTH_SECRET = SECRET;
  process.env.MONGODB_URI = 'mongodb://stub.invalid/admin';
  route = await import('../src/app/api/admin/platform-font/route');
});

const chain = (value: () => unknown): any => {
  const q: any = { select: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  doc = { _id: SETTINGS_ID, globalType: 'platformSettings', platform: { theme: 'claude' } };
  level = 'owner';
  audits = [];
  auditFails = false;
  revertFails = false;
  updates = [];
  const saved = { connect: (mongoose as any).connect, user: UserModel.findById, one: SettingsModel.findOne, update: SettingsModel.findOneAndUpdate, updateOne: SettingsModel.updateOne, audit: fontSteps.audit };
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
    if (revertFails) throw new Error('down');
    if (update.$unset) delete doc!.platformFont;
    else doc = { ...doc, ...update.$set };
    return { matchedCount: 1 };
  };
  fontSteps.audit = (async (...args: any[]) => {
    if (auditFails) throw new Error('audit down');
    audits.push(args);
    return { id: 'a1' };
  }) as typeof fontSteps.audit;
  restore = () => {
    (mongoose as any).connect = saved.connect;
    UserModel.findById = saved.user;
    Object.assign(SettingsModel, { findOne: saved.one, findOneAndUpdate: saved.update, updateOne: saved.updateOne });
    fontSteps.audit = saved.audit;
  };
});

afterEach(() => restore());

async function send(method: 'GET' | 'PUT', payload?: unknown, bearer = true): Promise<Response> {
  const headers: Record<string, string> = {};
  if (bearer) headers.authorization = 'Bearer ' + (await signSession({ sub: ADMIN, role: 'admin' }, SECRET, ADMIN_AUDIENCE));
  if (payload !== undefined) headers['content-type'] = 'application/json';
  const request = new Request('http://admin.test/api/admin/platform-font', { method, headers, body: payload === undefined ? undefined : typeof payload === 'string' ? payload : JSON.stringify(payload) });
  return route[method](request);
}

test('nothing saved yet: classic, marked as default', async () => {
  const view = await (await send('GET')).json();
  assert.deepEqual([view.font, view.isDefault, view.canEdit], ['classic', true, true]);
});

test('only the owner level may save (settings.appearance.write); operations may read', async () => {
  assert.equal((await send('GET', undefined, false)).status, 401);
  assert.equal((await send('PUT', { font: 'bold' }, false)).status, 401);
  for (const other of ['finance', 'customer_support']) {
    level = other;
    assert.equal((await send('PUT', { font: 'bold' })).status, 403, other);
  }
  level = 'operations';
  assert.equal((await (await send('GET')).json()).canEdit, false);
  assert.equal((await send('PUT', { font: 'bold' })).status, 403);
  assert.equal(updates.length, 0);
});

test('the capability matrix allows an admin to write the platformFont field', () => {
  assert.doesNotThrow(() => assertCan('admin', 'update', 'platformSettings', ['platformFont']));
});

test('a saved pairing is stored under platformFont (the theme is left alone), audited, and read back', async () => {
  assert.equal((await send('PUT', { font: 'editorial', reason: 'easier to read' })).status, 200);
  assert.deepEqual(Object.keys(updates[0].update.$set), ['platformFont']);
  assert.equal(updates[0].update.$set.platformFont.font, 'editorial');
  assert.equal(updates[0].update.$set.platformFont.updatedBy, ADMIN);
  assert.deepEqual(doc!.platform, { theme: 'claude' });
  assert.equal(audits[0][0], 'platform_font.update');
  assert.deepEqual(audits[0][4], { reason: 'easier to read', before: 'classic', after: 'editorial' });
  const view = await (await send('GET')).json();
  assert.deepEqual([view.font, view.isDefault, view.updatedBy], ['editorial', false, 'Olive']);
});

test('a pairing that is not on the whitelist is 422 and nothing is written', async () => {
  for (const font of ['inter', 'Classic', '', 7, null, { $ne: 1 }]) {
    const response = await send('PUT', { font });
    assert.equal(response.status, 422, JSON.stringify(font));
    assert.equal((await response.json()).issues[0].path, 'font');
  }
  assert.equal((await send('PUT', '{not json')).status, 400);
  assert.equal(updates.length + audits.length, 0);
});

test('saving the same pairing again writes nothing', async () => {
  await send('PUT', { font: 'modern' });
  await send('PUT', { font: 'modern' });
  assert.equal(updates.length, 1);
  assert.equal(audits.length, 1);
});

test('if the audit entry cannot be written, the pairing is put back and the call fails', async () => {
  auditFails = true;
  const response = await send('PUT', { font: 'friendly' });
  assert.equal(response.status, 500);
  assert.equal((await response.json()).error, FONT_NOT_RECORDED);
  assert.equal(doc!.platformFont, undefined);

  doc!.platformFont = { font: 'bold' };
  assert.equal((await send('PUT', { font: 'friendly' })).status, 500);
  assert.deepEqual(doc!.platformFont, { font: 'bold' });

  revertFails = true;
  const stuck = await send('PUT', { font: 'modern' });
  assert.equal((await stuck.json()).error, FONT_NOT_UNDONE);
});

test('no settings document is 404', async () => {
  doc = null;
  assert.equal((await send('GET')).status, 404);
  assert.equal((await send('PUT', { font: 'bold' })).status, 404);
});

test('parse, read and next are plain functions', () => {
  assert.equal(readStoredFont({ font: 'gone' }).font, 'classic');
  assert.equal(readStoredFont(undefined).isDefault, true);
  assert.equal(readStoredFont({ font: 'bold', updatedBy: 'not-an-id' }).updatedBy, null);
  assert.equal(parseFontUpdate({ font: 'bold', reason: 'x'.repeat(301) }).ok, false);
  assert.deepEqual(nextFont('bold', ADMIN, new Date('2026-12-08T00:00:00Z')), { font: 'bold', updatedBy: ADMIN, updatedAt: '2026-12-08T00:00:00.000Z' });
});
