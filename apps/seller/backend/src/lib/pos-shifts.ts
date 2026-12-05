import mongoose from 'mongoose';
import type { PosShift as PosShiftView } from '@markaz/contracts';
import { POS_ERROR_CODES, shiftCashSummary } from '@/lib/contracts';
import { HttpError, isDuplicateKeyError } from '@/lib/http';
import { Order, PosShift, Return, writeAuditLog } from '@/lib/services';

/*
 * Sprint 10 (EP-34.US02.T04, D-124): cash shifts. A cashier opens a shift at a register with the starting cash and closes it with the counted cash; the
 * expected cash (starting cash + the cash POS orders of the shift - the cash paid back out of it, S10-B3) and the difference (counted - expected) are stored. One open shift per cashier and per
 * register (unique PARTIAL indexes). A cashier closes only their own shift; the owner or a manager (pos.shifts.manage) may force close anyone's with a
 * reason. Every change is ONE compare-and-set on the shift's revision, then an audit entry. Money is whole rupees.
 */

export interface ShiftActor {
  userId: string;
  userObjectId: mongoose.Types.ObjectId;
  role: string;
}

type Row = Record<string, any>;

const iso = (value: unknown): string | null => (value instanceof Date ? value.toISOString() : typeof value === 'string' && value !== '' ? value : null);
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

export function toPosShift(row: Row): PosShiftView {
  return {
    id: String(row._id),
    cashierId: String(row.cashier),
    register: String(row.register ?? ''),
    status: row.status === 'closed' ? 'closed' : 'open',
    startingCash: num(row.startingCash) ?? 0,
    openedAt: iso(row.openedAt) ?? new Date(0).toISOString(),
    countedCash: num(row.countedCash),
    cashSales: num(row.cashSales),
    cashOut: num(row.cashOut),
    expectedCash: num(row.expectedCash),
    difference: num(row.difference),
    closedAt: iso(row.closedAt),
    closedBy: row.closedBy ? String(row.closedBy) : null,
    forceClosed: row.forceClosed === true,
    closeReason: typeof row.closeReason === 'string' ? row.closeReason : null,
    revision: typeof row.revision === 'number' ? row.revision : 0,
  };
}

async function audit(action: string, storeId: string, actor: ShiftActor, details: Record<string, unknown>): Promise<void> {
  try {
    await writeAuditLog(action, 'store', storeId, 'seller:' + actor.userId, { actorRole: actor.role, ...details, at: new Date().toISOString() });
  } catch (err) {
    console.error('[seller-backend] could not write the POS shift audit entry', err instanceof Error ? err.name : 'unknown');
  }
}

/** Which unique rule a duplicate key broke: the cashier's open shift or the register's. */
function busyError(err: unknown): HttpError {
  const pattern = (err as { keyPattern?: Record<string, unknown>; message?: string }).keyPattern ?? {};
  const message = String((err as { message?: string }).message ?? '');
  if ('register' in pattern || message.includes('store_register_open_unique')) {
    return new HttpError(409, 'Another shift is already open at this register. Close it first.', POS_ERROR_CODES.REGISTER_BUSY, 'register');
  }
  return new HttpError(409, 'You already have an open shift. Close it before opening another.', POS_ERROR_CODES.SHIFT_ALREADY_OPEN);
}

export async function openShift(storeId: string, actor: ShiftActor, body: { register: string; startingCash: number }, now: Date = new Date()): Promise<PosShiftView> {
  let created: Row;
  try {
    created = (await PosShift.create({ store: storeId, cashier: actor.userObjectId, register: body.register, status: 'open', startingCash: body.startingCash, openedAt: now, revision: 0 })) as unknown as Row;
  } catch (err) {
    if (isDuplicateKeyError(err)) throw busyError(err);
    throw err;
  }
  const row = typeof created.toObject === 'function' ? created.toObject() : created;
  await audit('pos.shift.open', storeId, actor, { shiftId: String(row._id), register: body.register, startingCash: body.startingCash });
  return toPosShift(row);
}

/** The shifts a person may see: their own, or (pos.shifts.manage) every shift of the store. Newest first, at most 50. */
export async function listShifts(storeId: string, actor: ShiftActor, seesAll: boolean): Promise<{ shifts: PosShiftView[] }> {
  const filter = seesAll ? { store: storeId } : { store: storeId, cashier: actor.userObjectId };
  const rows = (await PosShift.find(filter).sort({ openedAt: -1 }).limit(50).lean()) as unknown as Row[];
  return { shifts: rows.map(toPosShift) };
}

/** The cash a counter order left in the drawer: posCashNet (cash given minus change, S10-B3); an order without it counts its total when it was paid in cash. */
function cashOfOrder(row: Row): number {
  const net = num(row.posCashNet);
  if (net !== null) return Math.max(0, Math.round(net));
  return row.paymentMethod === 'cash' ? Math.max(0, Math.round(num(row.total) ?? 0)) : 0;
}

/**
 * The cash of a shift's drawer (S10-B3, whole rupees):
 *   cashSales  the cash of its POS orders, except an order voided in this same shift (or cancelled without naming a shift)
 *   cashOut    the cash paid back out of this drawer: voids of sales made in another shift (voidShift = this one) and cash refunds (Return.posShift)
 */
export async function cashOfShift(storeId: string, shiftId: unknown): Promise<{ cashSales: number; cashOut: number }> {
  const shift = String(shiftId);
  const sold = (await Order.find({ store: storeId, posShift: shiftId, channel: 'pos' }).select('status total paymentMethod posCashNet voidShift').lean()) as unknown as Row[];
  const cashSales = sold
    .filter((row) => !(row.status === 'cancelled' && (row.voidShift === undefined || row.voidShift === null || String(row.voidShift) === shift)))
    .reduce((sum, row) => sum + cashOfOrder(row), 0);
  const voided = (await Order.find({ store: storeId, voidShift: shiftId, channel: 'pos' }).select('total paymentMethod posCashNet posShift').lean()) as unknown as Row[];
  const voidOut = voided.filter((row) => String(row.posShift) !== shift).reduce((sum, row) => sum + cashOfOrder(row), 0);
  const refunds = (await Return.find({ store: storeId, posShift: shiftId }).select('refunds').lean()) as unknown as Row[];
  const refundOut = refunds.reduce(
    (sum, row) => sum + (Array.isArray(row.refunds) ? (row.refunds as Row[]) : []).filter((r) => r.method === 'cash').reduce((s, r) => s + Math.max(0, Math.round(num(r.amount) ?? 0)), 0),
    0,
  );
  return { cashSales, cashOut: voidOut + refundOut };
}

export interface CloseInput {
  countedCash: number;
  revision: number;
  reason?: string;
}

/**
 * Closes a shift. The cashier closes their own; someone else's needs pos.shifts.manage (else 403 NOT_YOUR_SHIFT) and a reason (a force close, else 400 reason).
 *   404 unknown shift of this store   409 SHIFT_NOT_OPEN   409 SHIFT_CHANGED (the revision moved)
 */
export async function closeShift(storeId: string, actor: ShiftActor, shiftId: string, body: CloseInput, canManage: boolean, now: Date = new Date()): Promise<PosShiftView> {
  if (!mongoose.isValidObjectId(shiftId)) throw new HttpError(404, 'Shift not found');
  const current = (await PosShift.findOne({ _id: shiftId, store: storeId }).lean()) as unknown as Row | null;
  if (!current) throw new HttpError(404, 'Shift not found');
  const own = String(current.cashier) === actor.userId;
  if (!own && !canManage) throw new HttpError(403, 'You can only close your own shift.', POS_ERROR_CODES.NOT_YOUR_SHIFT);
  const reason = body.reason?.trim() ?? '';
  if (!own && reason === '') throw new HttpError(400, 'Give a reason to close another cashier\'s shift.', 'ACCOUNT_BODY_INVALID', 'reason');
  if (current.status !== 'open') throw new HttpError(409, 'This shift is already closed.', POS_ERROR_CODES.SHIFT_NOT_OPEN);

  const { cashSales, cashOut } = await cashOfShift(storeId, current._id);
  const { expectedCash, difference } = shiftCashSummary(num(current.startingCash) ?? 0, cashSales, body.countedCash, cashOut);
  const updated = (await PosShift.findOneAndUpdate(
    { _id: current._id, store: storeId, status: 'open', revision: body.revision },
    {
      $set: {
        status: 'closed',
        countedCash: body.countedCash,
        cashSales,
        cashOut,
        expectedCash,
        difference,
        closedAt: now,
        closedBy: actor.userObjectId,
        forceClosed: !own,
        closeReason: reason === '' ? null : reason,
      },
      $inc: { revision: 1 },
    },
    { new: true },
  ).lean()) as unknown as Row | null;
  if (!updated) throw new HttpError(409, 'This shift was changed in another tab. Reload and try again.', POS_ERROR_CODES.SHIFT_CHANGED);
  await audit(own ? 'pos.shift.close' : 'pos.shift.force_close', storeId, actor, {
    shiftId: String(current._id),
    cashier: String(current.cashier),
    register: current.register,
    countedCash: body.countedCash,
    expectedCash,
    difference,
    ...(own ? {} : { reason }),
  });
  return toPosShift(updated);
}
