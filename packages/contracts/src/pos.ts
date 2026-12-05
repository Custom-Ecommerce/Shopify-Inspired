import { z } from 'zod';
import { objectIdSchema } from './object-id';

/*
 * Sprint 10 (EP-34.US02, D-124): the POS cashier settings, the manager PIN and the cash shift. Money is whole rupees. Every body is strict.
 */

// ------------------------------------------------------------------------------------------------- cashier settings

/** A cashier may give at most this percent of discount without a manager PIN, unless the store sets another limit (owner answer 2026-12-05). */
export const POS_DISCOUNT_LIMIT_DEFAULT = 5;
export const POS_RECEIPT_TEXT_MAX = 200;
export const POS_RECEIPT_STORE_NAME_MAX = 80;

const NO_HTML = /[<>]/;

/** Plain text, line breaks kept, other control characters removed, no < or >. */
const receiptText = (max: number, label: string) =>
  z
    .string({ error: label + ' must be text' })
    .transform((value) => value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim())
    .pipe(z.string().max(max, label + ' can be at most ' + max + ' characters').refine((value) => !NO_HTML.test(value), label + ' cannot contain < or >'));

/** One line of plain text. */
const receiptLine = (max: number, label: string) =>
  z
    .string({ error: label + ' must be text' })
    .transform((value) => value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim())
    .pipe(z.string().max(max, label + ' can be at most ' + max + ' characters').refine((value) => !NO_HTML.test(value), label + ' cannot contain < or >'));

/** An empty string or null clears the text. */
const clearable = <T extends z.ZodType<string>>(schema: T) => z.union([z.literal(''), z.null(), schema]).transform((value) => (value === '' || value === null ? null : (value as string)));

const discountLimit = z
  .number({ error: 'the cashier discount limit must be a number' })
  .int('the cashier discount limit must be a whole percent')
  .min(0, 'the cashier discount limit cannot be negative')
  .max(100, 'the cashier discount limit can be at most 100 percent');

/** The settings group 'pos' of PATCH /api/stores/:id. Owner and manager only (settings.write). */
export const storePosUpdateSchema = z
  .object({
    cashierDiscountLimitPercent: discountLimit,
    receiptHeader: clearable(receiptText(POS_RECEIPT_TEXT_MAX, 'the receipt header')),
    receiptFooter: clearable(receiptText(POS_RECEIPT_TEXT_MAX, 'the receipt footer')),
    /** The name printed on the receipt; null prints the store's own name. */
    receiptStoreName: clearable(receiptLine(POS_RECEIPT_STORE_NAME_MAX, 'the store name on the receipt')),
  })
  .partial()
  .strict();
export type StorePosUpdate = z.output<typeof storePosUpdateSchema>;

export const POS_SETTINGS_KEYS = ['cashierDiscountLimitPercent', 'receiptHeader', 'receiptFooter', 'receiptStoreName'] as const;

export const storePosSettingsSchema = z.object({
  cashierDiscountLimitPercent: z.number().int().min(0).max(100),
  receiptHeader: z.string().nullable(),
  receiptFooter: z.string().nullable(),
  receiptStoreName: z.string().nullable(),
});
export type StorePosSettings = z.output<typeof storePosSettingsSchema>;

export const DEFAULT_POS_SETTINGS: Readonly<StorePosSettings> = Object.freeze({
  cashierDiscountLimitPercent: POS_DISCOUNT_LIMIT_DEFAULT,
  receiptHeader: null,
  receiptFooter: null,
  receiptStoreName: null,
});

/** Tolerant reader: each stored value that does not pass its rule (an old or hand-edited document) reads as the default. */
export function resolvePosSettings(stored: unknown): StorePosSettings {
  const source = typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? (stored as Record<string, unknown>) : {};
  const out: Record<string, unknown> = { ...DEFAULT_POS_SETTINGS };
  for (const key of POS_SETTINGS_KEYS) {
    if (source[key] === undefined) continue;
    const parsed = storePosUpdateSchema.safeParse({ [key]: source[key] });
    if (parsed.success) out[key] = (parsed.data as Record<string, unknown>)[key] ?? (key === 'cashierDiscountLimitPercent' ? POS_DISCOUNT_LIMIT_DEFAULT : null);
  }
  return out as StorePosSettings;
}

// ------------------------------------------------------------------------------------------------------ manager PIN

/** PUT /api/stores/:id/pos/pin: the signed-in owner or manager sets (or replaces) their own PIN. */
export const managerPinSetRequestSchema = z
  .object({ pin: z.string({ error: 'enter a PIN of 4 to 6 digits' }).regex(/^\d{4,6}$/, 'the PIN must be 4 to 6 digits') })
  .strict();

/** What an approval carries inside a counter request (B3): who approves, their PIN, and why. */
export const managerApprovalSchema = z
  .object({
    approverId: objectIdSchema,
    pin: z.string({ error: 'enter the manager PIN' }).regex(/^\d{4,6}$/, 'the PIN must be 4 to 6 digits'),
  })
  .strict();
export type ManagerApproval = z.output<typeof managerApprovalSchema>;

export const POS_ERROR_CODES = {
  PIN_INVALID: 'PIN_INVALID',
  PIN_LOCKED: 'PIN_LOCKED',
  PIN_NOT_SET: 'PIN_NOT_SET',
  SHIFT_ALREADY_OPEN: 'SHIFT_ALREADY_OPEN',
  REGISTER_BUSY: 'REGISTER_BUSY',
  SHIFT_NOT_OPEN: 'SHIFT_NOT_OPEN',
  SHIFT_CHANGED: 'SHIFT_CHANGED',
  NOT_YOUR_SHIFT: 'NOT_YOUR_SHIFT',
} as const;

// ------------------------------------------------------------------------------------------------------------ shifts

export const POS_REGISTER_MAX = 40;
export const POS_CASH_MAX = 100_000_000;
export const POS_SHIFT_REASON_MAX = 300;

const cash = (label: string) =>
  z
    .number({ error: label + ' must be a number of rupees' })
    .int(label + ' must be whole rupees')
    .min(0, label + ' cannot be negative')
    .max(POS_CASH_MAX, label + ' is too large');

/** A register (till) is named by the store: letters, digits, space, dash and underscore. */
export const posRegisterSchema = z
  .string({ error: 'name the register' })
  .trim()
  .min(1, 'name the register')
  .max(POS_REGISTER_MAX, 'the register name can be at most ' + POS_REGISTER_MAX + ' characters')
  .regex(/^[\p{L}\p{N} _-]+$/u, 'use letters, digits, spaces, - and _ in the register name');

/** POST /api/stores/:id/pos/shifts: open a shift. */
export const posShiftOpenRequestSchema = z.object({ register: posRegisterSchema, startingCash: cash('the starting cash') }).strict();

/** POST /api/stores/:id/pos/shifts/:shiftId/close. A manager closing another cashier's shift must give a reason (a force close). */
export const posShiftCloseRequestSchema = z
  .object({
    countedCash: cash('the counted cash'),
    revision: z.number({ error: 'revision must be a number' }).int().min(0),
    reason: z
      .string()
      .trim()
      .max(POS_SHIFT_REASON_MAX, 'the reason can be at most ' + POS_SHIFT_REASON_MAX + ' characters')
      .refine((value) => !NO_HTML.test(value), 'the reason cannot contain < or >')
      .optional(),
  })
  .strict();

export const POS_SHIFT_STATUSES = ['open', 'closed'] as const;
export type PosShiftStatus = (typeof POS_SHIFT_STATUSES)[number];

export interface PosShift {
  id: string;
  cashierId: string;
  register: string;
  status: PosShiftStatus;
  startingCash: number;
  openedAt: string;
  /** Set when closed. */
  countedCash: number | null;
  /** Cash sales of the shift, at close (whole rupees). */
  cashSales: number | null;
  /** startingCash + cashSales. */
  expectedCash: number | null;
  /** countedCash - expectedCash: negative is short, positive is over. */
  difference: number | null;
  closedAt: string | null;
  closedBy: string | null;
  forceClosed: boolean;
  closeReason: string | null;
  revision: number;
}

/** expected = starting cash + cash sales; difference = counted - expected. Whole rupees in, whole rupees out. */
export function shiftCashSummary(startingCash: number, cashSales: number, countedCash: number): { expectedCash: number; difference: number } {
  const expectedCash = Math.round(startingCash) + Math.round(cashSales);
  return { expectedCash, difference: Math.round(countedCash) - expectedCash };
}
