import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

/**
 * Sprint 10 (EP-34.US02.T02, D-124): the manager PIN of the POS. An owner or a manager holds a 4 to 6 digit PIN; the counter asks for it before a
 * refund, a void, a discount above the cashier limit or a price override. Only a salted scrypt hash is stored (never the PIN), the compare is
 * constant time, and failed tries lock the PIN like the login limiter does an account. Pure helpers here; the store, the audit and the database
 * write are in the seller backend (lib/pos-pin.ts).
 */

export const MANAGER_PIN_PATTERN = /^\d{4,6}$/;

/** The roles that may hold a PIN and approve with it. A cashier, staff or support never approves. */
export const PIN_APPROVER_ROLES = ['owner', 'manager'] as const;
export type PinApproverRole = (typeof PIN_APPROVER_ROLES)[number];

/** The counter actions that need a manager PIN. */
export const PIN_ACTIONS = ['refund', 'void', 'discount_over_limit', 'price_override'] as const;
export type PinAction = (typeof PIN_ACTIONS)[number];

/** 5 wrong PINs in a row lock that PIN for 15 minutes. Stricter than a login (8 and 10 minutes): a PIN has at most a million values. */
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_DURATION_MS = 15 * 60 * 1000;

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const KEY_LENGTH = 32;
const PREFIX = 'scrypt1';

export function isValidManagerPin(pin: unknown): pin is string {
  return typeof pin === 'string' && MANAGER_PIN_PATTERN.test(pin);
}

export function isPinApproverRole(role: unknown): role is PinApproverRole {
  return typeof role === 'string' && (PIN_APPROVER_ROLES as readonly string[]).includes(role);
}

export function isPinAction(action: unknown): action is PinAction {
  return typeof action === 'string' && (PIN_ACTIONS as readonly string[]).includes(action);
}

/** "scrypt1$<salt hex>$<hash hex>". Throws on a PIN that is not 4 to 6 digits, so a bad value is never stored. */
export async function hashManagerPin(pin: string): Promise<string> {
  if (!isValidManagerPin(pin)) throw new Error('A manager PIN is 4 to 6 digits.');
  const salt = randomBytes(16);
  const hash = await scrypt(pin, salt, KEY_LENGTH);
  return PREFIX + '$' + salt.toString('hex') + '$' + hash.toString('hex');
}

/** Constant time over the hash. A malformed stored value or PIN is false, never a throw. */
export async function verifyManagerPin(pin: unknown, stored: unknown): Promise<boolean> {
  if (!isValidManagerPin(pin) || typeof stored !== 'string') return false;
  const [prefix, saltHex, hashHex] = stored.split('$');
  if (prefix !== PREFIX || !saltHex || !hashHex || !/^[0-9a-f]+$/.test(saltHex) || !/^[0-9a-f]+$/.test(hashHex)) return false;
  const expected = Buffer.from(hashHex, 'hex');
  if (expected.length !== KEY_LENGTH) return false;
  const actual = await scrypt(pin, Buffer.from(saltHex, 'hex'), KEY_LENGTH);
  return timingSafeEqual(actual, expected);
}

export interface PinLockState {
  failedAttempts: number;
  lockedUntil: Date | null;
}

export function isPinLocked(state: PinLockState, now: Date = new Date()): boolean {
  return state.lockedUntil !== null && state.lockedUntil.getTime() > now.getTime();
}

/** One wrong PIN. While locked nothing changes; after the lock ends the count starts again from zero. */
export function recordPinFailure(state: PinLockState, now: Date = new Date()): PinLockState {
  if (isPinLocked(state, now)) return { failedAttempts: state.failedAttempts, lockedUntil: state.lockedUntil };
  const expired = state.lockedUntil !== null && state.lockedUntil.getTime() <= now.getTime();
  const attempts = (expired ? 0 : state.failedAttempts) + 1;
  if (attempts >= MAX_PIN_ATTEMPTS) return { failedAttempts: 0, lockedUntil: new Date(now.getTime() + PIN_LOCK_DURATION_MS) };
  return { failedAttempts: attempts, lockedUntil: null };
}

export function recordPinSuccess(): PinLockState {
  return { failedAttempts: 0, lockedUntil: null };
}
