import mongoose from 'mongoose';
import { POS_ERROR_CODES } from '@/lib/contracts';
import { HttpError, isDuplicateKeyError } from '@/lib/http';
import {
  hashManagerPin,
  isPinAction,
  isPinApproverRole,
  isPinLocked,
  PosManagerPin,
  recordPinFailure,
  recordPinSuccess,
  Store,
  StoreMember,
  verifyManagerPin,
  writeAuditLog,
} from '@/lib/services';

/*
 * Sprint 10 (EP-34.US02.T02, D-124): the manager PIN of the POS. An owner or a manager sets their own 4 to 6 digit PIN (only a salted scrypt hash is stored);
 * the counter asks for an approver and their PIN before a refund, a void, a discount above the cashier limit or a price override. 5 wrong PINs lock that PIN
 * for 15 minutes. Every approval and every refusal is audited with who approved and who asked; the PIN itself is never logged, audited or answered.
 */

export interface PinActor {
  userId: string;
  userObjectId: mongoose.Types.ObjectId;
  role: string;
}

type Row = Record<string, any>;

async function audit(action: string, storeId: string, actorId: string, details: Record<string, unknown>): Promise<void> {
  try {
    await writeAuditLog(action, 'store', storeId, 'seller:' + actorId, { ...details, at: new Date().toISOString() });
  } catch (err) {
    console.error('[seller-backend] could not write the POS PIN audit entry', err instanceof Error ? err.name : 'unknown');
  }
}

const pinInvalid = (): HttpError => new HttpError(403, 'That PIN is not right.', POS_ERROR_CODES.PIN_INVALID, 'pin');

/** PUT /api/stores/:id/pos/pin: the signed-in owner or manager sets (or replaces) their own PIN. A cashier, staff or support never holds one. */
export async function setManagerPin(storeId: string, actor: PinActor, pin: string): Promise<{ set: true }> {
  if (!isPinApproverRole(actor.role)) throw new HttpError(403, 'Only the owner or a manager can hold a manager PIN.', 'CAPABILITY_DENIED');
  const pinHash = await hashManagerPin(pin);
  const write = () =>
    PosManagerPin.findOneAndUpdate(
      { store: storeId, user: actor.userObjectId },
      { $set: { pinHash, failedAttempts: 0, lockedUntil: null }, $inc: { revision: 1 } },
      { upsert: true, new: true },
    )
      .select('_id')
      .lean();
  try {
    await write();
  } catch (err) {
    // Two first saves at once: the unique {store, user} lets one insert win; the other is now a plain update.
    if (!isDuplicateKeyError(err)) throw err;
    await write();
  }
  await audit('pos.pin.set', storeId, actor.userId, { actorRole: actor.role });
  return { set: true };
}

/** The role the approver holds in the store: owner, an ACTIVE manager, or null (anyone else cannot approve). */
async function approverRole(storeId: string, approverId: string): Promise<'owner' | 'manager' | null> {
  if (await Store.exists({ _id: storeId, owner: approverId })) return 'owner';
  const member = (await StoreMember.findOne({ store: storeId, user: approverId, status: 'active' }).select('role').lean()) as unknown as Row | null;
  return member?.role === 'manager' ? 'manager' : null;
}

export interface ApprovalInput {
  storeId: string;
  approverId: string;
  pin: string;
  action: string;
  /** Who asked at the counter (the cashier, or the manager themself). */
  requestedBy: { userId: string; role: string };
  /** What is being approved (an order id, an amount, a percent), for the audit. Never a secret. */
  detail?: Record<string, unknown>;
  now?: Date;
}

export interface Approval {
  approverId: string;
  approverRole: 'owner' | 'manager';
  action: string;
}

/**
 * Checks the approver and their PIN for one counter action. Answers the approval, or refuses:
 *   400 unknown action   403 PIN_INVALID (wrong PIN, or the person is not the owner or an active manager: the same answer, a guess learns nothing)
 *   409 PIN_NOT_SET      429 PIN_LOCKED (5 wrong PINs, 15 minutes)
 * A wrong PIN is counted with ONE compare-and-set on the row's revision.
 */
export async function approveWithManagerPin(input: ApprovalInput): Promise<Approval> {
  const now = input.now ?? new Date();
  if (!isPinAction(input.action)) throw new HttpError(400, 'This action does not take a manager PIN.', 'POS_ACTION_INVALID', 'action');
  if (!mongoose.isValidObjectId(input.approverId)) throw pinInvalid();
  const requested = { requestedBy: input.requestedBy.userId, requestedByRole: input.requestedBy.role, action: input.action, ...(input.detail ? { detail: input.detail } : {}) };

  const role = await approverRole(input.storeId, input.approverId);
  if (role === null) {
    await audit('pos.pin.denied', input.storeId, input.requestedBy.userId, { ...requested, approver: input.approverId, reason: 'not_an_approver' });
    throw pinInvalid();
  }
  const row = (await PosManagerPin.findOne({ store: input.storeId, user: input.approverId }).select('+pinHash failedAttempts lockedUntil revision').lean()) as unknown as Row | null;
  if (!row) throw new HttpError(409, 'This manager has not set a PIN yet.', POS_ERROR_CODES.PIN_NOT_SET, 'approverId');

  const state = { failedAttempts: typeof row.failedAttempts === 'number' ? row.failedAttempts : 0, lockedUntil: row.lockedUntil instanceof Date ? row.lockedUntil : null };
  if (isPinLocked(state, now)) throw locked(state.lockedUntil!, now);

  if (!(await verifyManagerPin(input.pin, row.pinHash))) {
    const next = recordPinFailure(state, now);
    await PosManagerPin.updateOne({ _id: row._id, revision: row.revision }, { $set: next, $inc: { revision: 1 } });
    await audit('pos.pin.denied', input.storeId, input.requestedBy.userId, { ...requested, approver: input.approverId, approverRole: role, reason: 'wrong_pin', locked: isPinLocked(next, now) });
    if (isPinLocked(next, now)) throw locked(next.lockedUntil!, now);
    throw pinInvalid();
  }
  if (state.failedAttempts > 0 || state.lockedUntil !== null) {
    await PosManagerPin.updateOne({ _id: row._id, revision: row.revision }, { $set: recordPinSuccess(), $inc: { revision: 1 } });
  }
  await audit('pos.pin.approve', input.storeId, input.approverId, { ...requested, approver: input.approverId, approverRole: role });
  return { approverId: input.approverId, approverRole: role, action: input.action };
}

function locked(until: Date, now: Date): HttpError {
  const minutes = Math.max(1, Math.ceil((until.getTime() - now.getTime()) / 60_000));
  return new HttpError(429, 'Too many wrong PINs. This PIN is locked for ' + minutes + ' more minute' + (minutes === 1 ? '' : 's') + '.', POS_ERROR_CODES.PIN_LOCKED, 'pin');
}
