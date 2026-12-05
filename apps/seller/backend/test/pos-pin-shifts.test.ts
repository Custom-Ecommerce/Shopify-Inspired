import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { AuditLog, Order, PosManagerPin, PosShift, Return, Store, StoreMember, signSession } from '@/lib/services';
import { SELLER_AUDIENCE } from '@/lib/accounts';
import { setMembershipLoader } from '../src/lib/data-plane';
import { setSessionUserLoader } from '../src/lib/session-user';
import { approveWithManagerPin } from '../src/lib/pos-pin';

// Sprint 10 (EP-34.US02.T02, T04, D-124): the manager PIN and the cash shifts, through the real route handlers. Models are stubbed in memory (the unique
// indexes are emulated); no database. The PIN is hashed for real (scrypt) and never appears in a row, an answer or an audit entry.

const SECRET = 'p'.repeat(40);
const OWNER = '65a000000000000000000001';
const MANAGER = '65a000000000000000000002';
const CASHIER = '65a000000000000000000003';
const CASHIER_2 = '65a000000000000000000004';
const STAFF = '65a000000000000000000005';
const STORE = '65a000000000000000000011';
const OTHER_STORE = '65a000000000000000000012';
const PIN = '482915';

type Row = Record<string, any>;
const tokens: Record<string, string> = {};
let pins: Row[];
let shifts: Row[];
let orders: Row[];
let audits: Row[];
let members: Record<string, string>;
let restore: () => void = () => {};
let nextId = 0x100;
const newId = () => new mongoose.Types.ObjectId('65a00000000000000000' + (nextId++).toString(16).padStart(4, '0'));

type Handler = (request: NextRequest, context: any) => Promise<Response>;
let pinPUT: Handler;
let shiftsGET: Handler;
let shiftsPOST: Handler;
let closePOST: Handler;

before(async () => {
  process.env.SELLER_AUTH_SECRET = SECRET;
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  for (const [name, id] of [['owner', OWNER], ['manager', MANAGER], ['cashier', CASHIER], ['cashier2', CASHIER_2], ['staff', STAFF]] as const) {
    tokens[name] = await signSession({ sub: id, role: 'seller' }, SECRET, SELLER_AUDIENCE);
  }
  pinPUT = (await import('../src/app/api/stores/[id]/pos/pin/route')).PUT as Handler;
  const list = await import('../src/app/api/stores/[id]/pos/shifts/route');
  shiftsGET = list.GET as Handler;
  shiftsPOST = list.POST as Handler;
  closePOST = (await import('../src/app/api/stores/[id]/pos/shifts/[shiftId]/close/route')).POST as Handler;
});

const same = (a: unknown, b: unknown) => String(a) === String(b);
const chain = (value: () => unknown) => {
  const q: any = { select: () => q, sort: () => q, limit: () => q, lean: async () => value() };
  return q;
};
const dup = (index: string) => Object.assign(new Error('E11000 duplicate key error index: ' + index), { code: 11000, keyPattern: index.includes('register') ? { store: 1, register: 1 } : { store: 1, cashier: 1 } });

beforeEach(() => {
  pins = [];
  shifts = [];
  orders = [];
  audits = [];
  members = { [MANAGER]: 'manager', [CASHIER]: 'cashier', [CASHIER_2]: 'cashier', [STAFF]: 'staff' };
  const S = Store as any;
  const M = StoreMember as any;
  const P = PosManagerPin as any;
  const H = PosShift as any;
  const O = Order as any;
  const A = AuditLog as any;
  const saved = {
    connect: (mongoose as any).connect,
    sExists: S.exists,
    mFindOne: M.findOne,
    pFindOne: P.findOne,
    pFOAU: P.findOneAndUpdate,
    pUpdateOne: P.updateOne,
    hCreate: H.create,
    hFind: H.find,
    hFindOne: H.findOne,
    hFOAU: H.findOneAndUpdate,
    oFind: O.find,
    rFind: (Return as any).find,
    aCreate: A.create,
  };
  (mongoose as any).connect = async () => mongoose;
  setSessionUserLoader(async () => ({ role: 'seller', accountStatus: 'active', tokenVersion: 0, emailVerifiedAt: new Date() }) as never);
  setMembershipLoader(async (storeId, userId) => (storeId === STORE && members[userId] ? { role: members[userId] } : null));
  S.exists = async (filter: Row) => (same(filter._id, STORE) && same(filter.owner, OWNER) ? { _id: STORE } : null);
  M.findOne = (filter: Row) => chain(() => (same(filter.store, STORE) && members[String(filter.user)] && filter.status === 'active' ? { role: members[String(filter.user)] } : null));
  P.findOne = (filter: Row) => chain(() => {
    const row = pins.find((p) => same(p.store, filter.store) && same(p.user, filter.user));
    return row ? { ...row } : null;
  });
  P.findOneAndUpdate = (filter: Row, update: Row, options: Row) => chain(() => {
    let row = pins.find((p) => same(p.store, filter.store) && same(p.user, filter.user));
    if (!row && options?.upsert) {
      row = { _id: newId(), store: filter.store, user: filter.user, revision: 0 };
      pins.push(row);
    }
    if (!row) return null;
    Object.assign(row, update.$set);
    row.revision += update.$inc?.revision ?? 0;
    return { _id: row._id };
  });
  P.updateOne = async (filter: Row, update: Row) => {
    const row = pins.find((p) => same(p._id, filter._id) && p.revision === filter.revision);
    if (row) {
      Object.assign(row, update.$set);
      row.revision += 1;
    }
    return { modifiedCount: row ? 1 : 0 };
  };
  H.create = async (doc: Row) => {
    if (shifts.some((s) => s.status === 'open' && same(s.store, doc.store) && same(s.cashier, doc.cashier))) throw dup('store_cashier_open_unique');
    if (shifts.some((s) => s.status === 'open' && same(s.store, doc.store) && s.register === doc.register)) throw dup('store_register_open_unique');
    const row = { _id: newId(), countedCash: null, cashSales: null, expectedCash: null, difference: null, closedAt: null, closedBy: null, forceClosed: false, closeReason: null, ...doc };
    shifts.push(row);
    return row;
  };
  H.find = (filter: Row) => chain(() => shifts.filter((s) => same(s.store, filter.store) && (filter.cashier === undefined || same(s.cashier, filter.cashier))).map((s) => ({ ...s })));
  H.findOne = (filter: Row) => chain(() => {
    const row = shifts.find((s) => same(s._id, filter._id) && same(s.store, filter.store));
    return row ? { ...row } : null;
  });
  H.findOneAndUpdate = (filter: Row, update: Row) => chain(() => {
    const row = shifts.find((s) => same(s._id, filter._id) && same(s.store, filter.store) && s.status === filter.status && s.revision === filter.revision);
    if (!row) return null;
    Object.assign(row, update.$set);
    row.revision += 1;
    return { ...row };
  });
  // S10-B3: the drawer reads the shift's POS orders (and the voids and cash refunds paid out of it; none here) and sums their cash itself.
  O.find = (filter: Row) => chain(() => orders.filter((o) => same(o.store, filter.store) && o.channel === filter.channel && (filter.posShift === undefined || same(o.posShift, filter.posShift)) && (filter.voidShift === undefined || same(o.voidShift, filter.voidShift))));
  (Return as any).find = () => chain(() => []);
  A.create = async (doc: Row) => {
    audits.push(doc);
    return { _id: newId() };
  };
  restore = () => {
    (mongoose as any).connect = saved.connect;
    S.exists = saved.sExists;
    M.findOne = saved.mFindOne;
    P.findOne = saved.pFindOne;
    P.findOneAndUpdate = saved.pFOAU;
    P.updateOne = saved.pUpdateOne;
    H.create = saved.hCreate;
    H.find = saved.hFind;
    H.findOne = saved.hFindOne;
    H.findOneAndUpdate = saved.hFOAU;
    O.find = saved.oFind;
    (Return as any).find = saved.rFind;
    A.create = saved.aCreate;
    setSessionUserLoader(null);
    setMembershipLoader(null);
  };
});

afterEach(() => restore());

const request = (method: string, path: string, who: string, body?: unknown) =>
  new NextRequest('http://seller.test/api/stores/' + path, {
    method,
    headers: { authorization: 'Bearer ' + tokens[who], ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const ctx = (id: string, extra: Row = {}) => ({ params: Promise.resolve({ id, ...extra }) });
const setPin = (who: string, pin: string, store = STORE) => pinPUT(request('PUT', store + '/pos/pin', who, { pin }), ctx(store));
const open = (who: string, body: Row) => shiftsPOST(request('POST', STORE + '/pos/shifts', who, body), ctx(STORE));
const close = (who: string, shiftId: string, body: Row) => closePOST(request('POST', STORE + '/pos/shifts/' + shiftId + '/close', who, body), ctx(STORE, { shiftId }));
const codeOf = async (res: Response): Promise<string | undefined> => {
  const body = (await res.clone().json().catch(() => ({}))) as { code?: string; errors?: Array<{ code?: string; field?: string }> };
  return body.code ?? body.errors?.[0]?.code;
};
const approve = (pin: string, approverId = MANAGER, action = 'refund') =>
  approveWithManagerPin({ storeId: STORE, approverId, pin, action, requestedBy: { userId: CASHIER, role: 'cashier' }, detail: { orderId: 'POS-1', amount: 1200 } });
const rejection = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return 'resolved';
  } catch (err) {
    const e = err as { status?: number; errorCode?: string };
    return e.status + ':' + (e.errorCode ?? '');
  }
};

// ------------------------------------------------------------------------------------------------------ manager PIN

test('the owner and a manager set their own PIN; only a salted hash is stored and nothing carries the PIN', async () => {
  for (const who of ['owner', 'manager']) {
    const res = await setPin(who, PIN);
    assert.equal(res.status, 200, who);
    assert.deepEqual(await res.json(), { set: true });
  }
  assert.equal(pins.length, 2);
  for (const row of pins) {
    assert.match(row.pinHash, /^scrypt1\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    assert.equal(row.failedAttempts, 0);
  }
  assert.notEqual(pins[0]!.pinHash, pins[1]!.pinHash, 'salted: the same PIN hashes differently');
  assert.ok(audits.every((a) => a.action === 'pos.pin.set'));
  assert.doesNotMatch(JSON.stringify(audits) + JSON.stringify(pins.map(({ pinHash: _h, ...rest }) => rest)), new RegExp(PIN));
});

test('a cashier, staff, a stranger store and a bad PIN are refused before anything is written', async () => {
  assert.equal(await codeOf(await setPin('cashier', PIN)), 'CAPABILITY_DENIED');
  assert.equal(await codeOf(await setPin('staff', PIN)), 'CAPABILITY_DENIED');
  assert.equal((await setPin('owner', PIN, OTHER_STORE)).status, 403);
  for (const pin of ['123', '1234567', '12ab']) assert.equal((await setPin('owner', pin)).status, 400, pin);
  assert.equal(pins.length, 0);
});

test('approve: the right PIN of an active manager or the owner passes and is audited with who approved and who asked', async () => {
  await setPin('manager', PIN);
  await setPin('owner', '9090');
  audits = [];
  assert.deepEqual(await approve(PIN), { approverId: MANAGER, approverRole: 'manager', action: 'refund' });
  assert.deepEqual(await approve('9090', OWNER, 'price_override'), { approverId: OWNER, approverRole: 'owner', action: 'price_override' });
  assert.equal(audits.length, 2);
  const entry = audits[0]!;
  assert.equal(entry.action, 'pos.pin.approve');
  assert.equal(entry.details.approver, MANAGER);
  assert.equal(entry.details.approverRole, 'manager');
  assert.equal(entry.details.requestedBy, CASHIER);
  assert.equal(entry.details.requestedByRole, 'cashier');
  const text = JSON.stringify(audits);
  assert.ok(text.includes(MANAGER) && text.includes(CASHIER) && text.includes('refund') && text.includes('POS-1'), 'approver, requester, action and what was approved');
  assert.doesNotMatch(text, new RegExp(PIN));
});

test('approve: a wrong PIN is 403 PIN_INVALID and counted; 5 in a row lock the PIN (429 PIN_LOCKED), even for the right PIN; every refusal is audited', async () => {
  await setPin('manager', PIN);
  audits = [];
  for (let i = 1; i <= 4; i += 1) {
    assert.equal(await rejection(approve('000000')), '403:PIN_INVALID', 'try ' + i);
    assert.equal(pins[0]!.failedAttempts, i);
  }
  assert.equal(await rejection(approve('000000')), '429:PIN_LOCKED');
  assert.ok(pins[0]!.lockedUntil instanceof Date);
  assert.equal(await rejection(approve(PIN)), '429:PIN_LOCKED', 'locked means locked, the right PIN included');
  assert.equal(audits.filter((a) => a.action === 'pos.pin.denied').length, 5);
  // A new PIN (set by the manager) clears the lock.
  await setPin('manager', '777111');
  assert.deepEqual((await approve('777111')).approverRole, 'manager');
});

test('approve: a cashier, staff or an unknown person cannot approve (the same answer as a wrong PIN); a manager without a PIN is 409; an unknown action is 400', async () => {
  await setPin('manager', PIN);
  for (const approver of [CASHIER, STAFF, '65a0000000000000000000ff', 'not-an-id']) assert.equal(await rejection(approve(PIN, approver)), '403:PIN_INVALID', approver);
  members[MANAGER] = 'manager';
  pins = [];
  assert.equal(await rejection(approve(PIN)), '409:PIN_NOT_SET');
  assert.equal(await rejection(approve(PIN, MANAGER, 'delete_store')), '400:POS_ACTION_INVALID');
});

test('a successful PIN resets the count of wrong tries', async () => {
  await setPin('manager', PIN);
  await rejection(approve('111111'));
  await rejection(approve('222222'));
  assert.equal(pins[0]!.failedAttempts, 2);
  await approve(PIN);
  assert.equal(pins[0]!.failedAttempts, 0);
});

// ------------------------------------------------------------------------------------------------------------ shifts

test('a cashier opens a shift with starting cash; a second open shift for the same cashier or register is a 409', async () => {
  const res = await open('cashier', { register: 'Till 1', startingCash: 5000 });
  assert.equal(res.status, 201);
  const { shift } = (await res.json()) as { shift: Row };
  assert.equal(shift.status, 'open');
  assert.equal(shift.startingCash, 5000);
  assert.equal(shift.cashierId, CASHIER);
  assert.equal(await codeOf(await open('cashier', { register: 'Till 2', startingCash: 0 })), 'SHIFT_ALREADY_OPEN');
  assert.equal(await codeOf(await open('cashier2', { register: 'Till 1', startingCash: 0 })), 'REGISTER_BUSY');
  assert.equal((await open('cashier2', { register: 'Till 2', startingCash: 100 })).status, 201);
  assert.equal((await open('cashier2', { register: 'Till 3', startingCash: 10.5 })).status, 400, 'whole rupees');
  assert.equal(await codeOf(await open('staff', { register: 'Till 9', startingCash: 0 })), 'CAPABILITY_DENIED');
  assert.ok(audits.some((a) => a.action === 'pos.shift.open'));
});

test('close: expected cash = starting cash + the cash POS orders of the shift; the difference (short or over) is stored', async () => {
  const { shift } = (await (await open('cashier', { register: 'Till 1', startingCash: 5000 })).json()) as { shift: Row };
  orders = [
    { store: STORE, posShift: shift.id, channel: 'pos', paymentMethod: 'cash', status: 'delivered', total: 1500 },
    { store: STORE, posShift: shift.id, channel: 'pos', paymentMethod: 'cash', status: 'delivered', total: 1000 },
    { store: STORE, posShift: shift.id, channel: 'pos', paymentMethod: 'card', status: 'delivered', total: 9000 },
    { store: STORE, posShift: shift.id, channel: 'pos', paymentMethod: 'cash', status: 'cancelled', total: 700 },
  ];
  const res = await close('cashier', shift.id, { countedCash: 7400, revision: shift.revision });
  assert.equal(res.status, 200);
  const closed = ((await res.json()) as { shift: Row }).shift;
  assert.equal(closed.status, 'closed');
  assert.equal(closed.cashSales, 2500);
  assert.equal(closed.expectedCash, 7500);
  assert.equal(closed.difference, -100, '100 rupees short');
  assert.equal(closed.forceClosed, false);
  assert.ok(audits.some((a) => a.action === 'pos.shift.close'));
  assert.equal(await codeOf(await close('cashier', shift.id, { countedCash: 7400, revision: closed.revision })), 'SHIFT_NOT_OPEN');
  // Closed, the cashier may open the next one.
  assert.equal((await open('cashier', { register: 'Till 1', startingCash: 0 })).status, 201);
});

test('close: a stale revision is a 409; a cashier cannot close another cashier\'s shift; a manager force closes it only with a reason', async () => {
  const { shift } = (await (await open('cashier', { register: 'Till 1', startingCash: 1000 })).json()) as { shift: Row };
  assert.equal(await codeOf(await close('cashier', shift.id, { countedCash: 1000, revision: 7 })), 'SHIFT_CHANGED');
  assert.equal(await codeOf(await close('cashier2', shift.id, { countedCash: 1000, revision: 0 })), 'NOT_YOUR_SHIFT');
  const noReason = await close('manager', shift.id, { countedCash: 1000, revision: 0 });
  assert.equal(noReason.status, 400);
  assert.equal(shifts[0]!.status, 'open');
  const res = await close('manager', shift.id, { countedCash: 1050, revision: 0, reason: 'Cashier left early' });
  assert.equal(res.status, 200);
  const closed = ((await res.json()) as { shift: Row }).shift;
  assert.equal(closed.forceClosed, true);
  assert.equal(closed.closeReason, 'Cashier left early');
  assert.equal(closed.closedBy, MANAGER);
  assert.equal(closed.difference, 50);
  assert.ok(audits.some((a) => a.action === 'pos.shift.force_close'));
});

test('close: an unknown shift or one of another store is a 404', async () => {
  assert.equal((await close('cashier', '65a0000000000000000000aa', { countedCash: 0, revision: 0 })).status, 404);
  assert.equal((await close('cashier', 'nope', { countedCash: 0, revision: 0 })).status, 404);
  shifts.push({ _id: new mongoose.Types.ObjectId('65a0000000000000000000ab'), store: OTHER_STORE, cashier: CASHIER, register: 'X', status: 'open', startingCash: 0, revision: 0 });
  assert.equal((await close('cashier', '65a0000000000000000000ab', { countedCash: 0, revision: 0 })).status, 404);
});

test('the list: a cashier sees their own shifts; the owner and a manager see every shift of the store', async () => {
  await open('cashier', { register: 'Till 1', startingCash: 0 });
  await open('cashier2', { register: 'Till 2', startingCash: 0 });
  const list = async (who: string) => ((await (await shiftsGET(request('GET', STORE + '/pos/shifts', who), ctx(STORE))).json()) as { shifts: Row[] }).shifts.map((s) => s.cashierId).sort();
  assert.deepEqual(await list('cashier'), [CASHIER]);
  assert.deepEqual(await list('manager'), [CASHIER, CASHIER_2].sort());
  assert.deepEqual(await list('owner'), [CASHIER, CASHIER_2].sort());
});
