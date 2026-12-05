import { z } from 'zod';
import { objectIdSchema } from './object-id';
import type { TaxSettings } from './tax';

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
  /** Cash sales of the shift, at close (whole rupees): the cash kept from its sales (cash given minus change), a sale voided in the same shift not counted. */
  cashSales: number | null;
  /** S10-B3: the cash paid out of this drawer, at close: cash refunds and voids of earlier shifts' sales made during this shift. Null before B3 closes. */
  cashOut: number | null;
  /** startingCash + cashSales - cashOut. */
  expectedCash: number | null;
  /** countedCash - expectedCash: negative is short, positive is over. */
  difference: number | null;
  closedAt: string | null;
  closedBy: string | null;
  forceClosed: boolean;
  closeReason: string | null;
  revision: number;
}

/** expected = starting cash + cash sales - cash paid out (S10-B3: refunds and voids); difference = counted - expected. Whole rupees in, whole rupees out. */
export function shiftCashSummary(startingCash: number, cashSales: number, countedCash: number, cashOut = 0): { expectedCash: number; difference: number } {
  const expectedCash = Math.round(startingCash) + Math.round(cashSales) - Math.round(cashOut);
  return { expectedCash, difference: Math.round(countedCash) - expectedCash };
}

// ------------------------------------------------------------------------------------------------------- sales (S10-B3)

/*
 * Sprint 10 (EP-34.US03, D-124): a sale at the counter. The client names the lines (product, variant, quantity), an optional discount, the payments and
 * an optional customer phone. Prices and tax come from the server: a line's unitPrice (or any other extra key) is dropped by the schema and never read.
 * One Idempotency-Key header per sale (a double click or a retry makes ONE sale).
 */

export const POS_SALE_LINES_MAX = 100;
export const POS_LINE_QTY_MAX = 999;
export const POS_PAYMENTS_MAX = 5;
export const POS_VOID_REASON_MAX = 200;

export const POS_SALE_ERROR_CODES = {
  PAYMENT_SHORT: 'POS_PAYMENT_SHORT',
  PAYMENT_INVALID: 'POS_PAYMENT_INVALID',
  APPROVAL_REQUIRED: 'POS_APPROVAL_REQUIRED',
  SALE_NOT_FOUND: 'POS_SALE_NOT_FOUND',
  SALE_CHANGED: 'POS_SALE_CHANGED',
  VOID_NOT_ALLOWED: 'POS_VOID_NOT_ALLOWED',
  REFUND_INVALID: 'POS_REFUND_INVALID',
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
  STORE_UNAVAILABLE: 'POS_STORE_UNAVAILABLE',
} as const;

/** The payment methods of a counter sale (same values as POS_PAYMENT_METHODS in sales-channel.ts). */
const SALE_PAYMENT_METHODS = ['cash', 'card', 'jazzcash', 'easypaisa', 'other'] as const;
export type PosSalePaymentMethod = (typeof SALE_PAYMENT_METHODS)[number];

/** One line. Not strict ON PURPOSE: a tampered unitPrice (or any other key) is stripped, so it can never reach the price. */
export const posSaleLineSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema,
  qty: z.number({ error: 'the quantity must be a number' }).int('the quantity must be a whole number').min(1, 'the quantity must be at least 1').max(POS_LINE_QTY_MAX, 'at most ' + POS_LINE_QTY_MAX + ' of one item'),
});

export const POS_DISCOUNT_TYPES = ['percent', 'amount'] as const;
export type PosDiscountType = (typeof POS_DISCOUNT_TYPES)[number];

export const posDiscountSchema = z
  .object({
    type: z.enum(POS_DISCOUNT_TYPES, { message: 'the discount is a percent or an amount' }),
    value: z.number({ error: 'the discount must be a number' }).int('the discount must be a whole number').min(0, 'the discount cannot be negative').max(POS_CASH_MAX, 'the discount is too large'),
  })
  .strict()
  .refine((d) => d.type !== 'percent' || d.value <= 100, { message: 'a percent discount is at most 100', path: ['value'] });
export type PosDiscount = z.output<typeof posDiscountSchema>;

export const posPaymentSchema = z
  .object({
    method: z.enum(SALE_PAYMENT_METHODS, { message: 'Choose how the customer paid.' }),
    amount: z.number({ error: 'the amount must be a number' }).int('the amount must be whole rupees').min(1, 'the amount must be at least Rs. 1').max(POS_CASH_MAX, 'the amount is too large'),
  })
  .strict();
export type PosPayment = z.output<typeof posPaymentSchema>;

/** A Pakistani mobile for the receipt, normalized by the backend; empty or null means none. Only digits, spaces, + and - are accepted here. */
const customerPhoneSchema = z.union([z.literal(''), z.null(), z.string().trim().max(20, 'the phone is too long').regex(/^\+?[\d\s-]{7,20}$/, 'enter a phone number')]).transform((v) => (v === '' || v === null ? null : v));

export const posSaleRequestSchema = z
  .object({
    lines: z.array(posSaleLineSchema).min(1, 'add at least one item').max(POS_SALE_LINES_MAX, 'at most ' + POS_SALE_LINES_MAX + ' lines in one sale'),
    discount: posDiscountSchema.nullable().optional(),
    payments: z.array(posPaymentSchema).min(1, 'add a payment').max(POS_PAYMENTS_MAX, 'at most ' + POS_PAYMENTS_MAX + ' payments'),
    customerPhone: customerPhoneSchema.optional(),
    /** Needed when the discount is above the cashier limit. */
    approval: managerApprovalSchema.optional(),
  })
  .strict();
export type PosSaleRequest = z.output<typeof posSaleRequestSchema>;

/** POST /api/stores/:id/pos/sales/:saleId/void: the same day only, with a manager PIN. */
export const posVoidRequestSchema = z
  .object({
    approval: managerApprovalSchema,
    reason: z.string({ error: 'give a reason' }).trim().min(3, 'give a reason').max(POS_VOID_REASON_MAX, 'the reason can be at most ' + POS_VOID_REASON_MAX + ' characters').refine((v) => !NO_HTML.test(v), 'the reason cannot contain < or >'),
  })
  .strict();

const POS_REFUND_METHODS = ['cash', 'bank', 'jazzcash', 'easypaisa'] as const;
export type PosRefundMethod = (typeof POS_REFUND_METHODS)[number];
const POS_REFUND_REASONS = ['damaged', 'wrong_item', 'changed_mind', 'other'] as const;

/** POST /api/stores/:id/pos/sales/:saleId/refunds: the lines that came back (restocked unless restock is false), how the money went back, a manager PIN. */
export const posRefundRequestSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            productId: objectIdSchema,
            variantId: objectIdSchema,
            quantity: z.number({ error: 'the quantity must be a number' }).int('the quantity must be a whole number').min(1, 'the quantity must be at least 1').max(POS_LINE_QTY_MAX),
            restock: z.boolean().default(true),
          })
          .strict(),
      )
      .min(1, 'choose at least one item')
      .max(POS_SALE_LINES_MAX),
    method: z.enum(POS_REFUND_METHODS, { message: 'Choose how the money was given back.' }),
    reason: z.enum(POS_REFUND_REASONS).default('other'),
    approval: managerApprovalSchema,
  })
  .strict();
export type PosRefundRequest = z.output<typeof posRefundRequestSchema>;

// ----------------------------------------------------------------------------------------------------- pure money rules

/** The rupees a counter discount takes off the subtotal: a percent rounds to the nearest rupee; never more than the subtotal. */
export function posDiscountAmount(subtotal: number, discount: PosDiscount | null | undefined): number {
  const base = Math.max(0, Math.round(subtotal));
  if (!discount) return 0;
  const raw = discount.type === 'percent' ? Math.round((base * Math.min(100, Math.max(0, discount.value))) / 100) : Math.round(discount.value);
  return Math.min(base, Math.max(0, raw));
}

/** True when the discount is above the cashier's limit percent of the subtotal (then a manager PIN is needed). */
export function posDiscountNeedsApproval(subtotal: number, amount: number, limitPercent: number): boolean {
  if (amount <= 0) return false;
  if (subtotal <= 0) return true;
  return amount * 100 > Math.round(subtotal) * Math.max(0, limitPercent);
}

export type PosPaymentProblem = 'short' | 'non_cash_over' | 'change_without_cash';

export interface PosPaymentSummary {
  /** The sum of every payment. */
  paid: number;
  /** paid - total, given back in cash. */
  change: number;
  /** The cash that stays in the drawer: the cash payments minus the change. */
  cashNet: number;
  /** The method recorded on the order: the one that paid the most (the first on a tie). payments[] is the truth. */
  primaryMethod: PosSalePaymentMethod;
}

/**
 * Split payments: the payments must reach the total; only cash may go over it (the change), and the change is at most the cash given. Whole rupees.
 * Returns the summary, or the problem.
 */
export function posPaymentSummary(total: number, payments: readonly PosPayment[]): PosPaymentSummary | { problem: PosPaymentProblem } {
  const due = Math.max(0, Math.round(total));
  const paid = payments.reduce((sum, p) => sum + Math.round(p.amount), 0);
  const cash = payments.filter((p) => p.method === 'cash').reduce((sum, p) => sum + Math.round(p.amount), 0);
  const nonCash = paid - cash;
  if (paid < due) return { problem: 'short' };
  if (nonCash > due) return { problem: 'non_cash_over' };
  const change = paid - due;
  if (change > cash) return { problem: 'change_without_cash' };
  let primary = payments[0]!;
  for (const p of payments) if (p.amount > primary.amount) primary = p;
  return { paid, change, cashNet: cash - change, primaryMethod: primary.method };
}

export const POS_PAYMENT_PROBLEM_MESSAGES: Readonly<Record<PosPaymentProblem, string>> = {
  short: 'The payments do not cover the total.',
  non_cash_over: 'Only cash can be more than the total (the change).',
  change_without_cash: 'The change cannot be more than the cash given.',
};

/** The day of a moment in Pakistan (UTC+5, no daylight saving), as YYYY-MM-DD: a sale may be voided on the day it was made. */
export function pakistanDayOf(at: Date): string {
  return new Date(at.getTime() + 5 * 3_600_000).toISOString().slice(0, 10);
}

/** The register's code in a receipt number: letters and digits of the register name, upper case, at most 8 (POS-R1-000123). "Till 1" is TILL1. */
export function registerCodeOf(register: string): string {
  const code = register.normalize('NFKD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return code === '' ? 'R' : code;
}

/** POS-<register code>-<sequence, 6 digits or more>. */
export function formatReceiptNumber(registerCode: string, sequence: number): string {
  return 'POS-' + registerCode + '-' + String(Math.max(1, Math.floor(sequence))).padStart(6, '0');
}

// ------------------------------------------------------------------------------------------------------- the receipt

export interface PosReceiptLine {
  title: string;
  variantTitle: string | null;
  sku: string | null;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PosReceiptPayment {
  method: PosSalePaymentMethod;
  label: string;
  amount: number;
}

/** What a receipt shows (80 mm thermal paper, A4, PDF and the WhatsApp text are all built from this). Whole rupees. */
export interface PosReceipt {
  receiptNumber: string;
  orderId: string;
  saleId: string;
  storeName: string;
  header: string | null;
  footer: string | null;
  register: string;
  cashierName: string;
  issuedAt: string;
  lines: PosReceiptLine[];
  subtotal: number;
  discount: number;
  /** Null when the store had no tax at the time of the sale. */
  taxLabel: string | null;
  taxMode: 'exclusive' | 'inclusive' | null;
  taxRatePercent: number;
  taxAmount: number;
  total: number;
  payments: PosReceiptPayment[];
  paid: number;
  change: number;
  customerPhone: string | null;
  voided: boolean;
  refunded: number;
}

export interface PosSaleView {
  id: string;
  orderId: string;
  receiptNumber: string;
  status: string;
  total: number;
  cashierId: string | null;
  shiftId: string | null;
  register: string;
  createdAt: string;
  voidedAt: string | null;
  refunded: number;
}

const rupees = (n: number): string => 'Rs. ' + Math.round(n).toLocaleString('en-PK');

/** The receipt as plain text (the WhatsApp message): one line per item, the totals, the payments. No phone number is put in it. */
export function posReceiptText(receipt: PosReceipt): string {
  const out: string[] = [receipt.storeName];
  if (receipt.header) out.push(receipt.header);
  out.push('Receipt ' + receipt.receiptNumber, new Date(receipt.issuedAt).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }), '');
  for (const line of receipt.lines) {
    const name = line.variantTitle && line.variantTitle !== 'Default' ? line.title + ' (' + line.variantTitle + ')' : line.title;
    out.push(line.qty + ' x ' + name + '  ' + rupees(line.lineTotal));
  }
  out.push('', 'Subtotal ' + rupees(receipt.subtotal));
  if (receipt.discount > 0) out.push('Discount -' + rupees(receipt.discount));
  if (receipt.taxLabel && receipt.taxAmount > 0) out.push(receipt.taxLabel + (receipt.taxMode === 'inclusive' ? ' (included) ' : ' ') + rupees(receipt.taxAmount));
  out.push('Total ' + rupees(receipt.total));
  for (const p of receipt.payments) out.push(p.label + ' ' + rupees(p.amount));
  if (receipt.change > 0) out.push('Change ' + rupees(receipt.change));
  if (receipt.voided) out.push('', 'VOID');
  if (receipt.footer) out.push('', receipt.footer);
  return out.join('\n');
}

/** A wa.me share link with the receipt text. With the sale's phone (digits only) it opens that chat; without one the seller picks the chat. */
export function posWhatsappUrl(receipt: PosReceipt): string {
  const digits = (receipt.customerPhone ?? '').replace(/\D/g, '');
  return 'https://wa.me/' + (digits.length >= 10 ? digits : '') + '?text=' + encodeURIComponent(posReceiptText(receipt));
}

// ------------------------------------------------------------------------------------------- S10-B4: the counter screen

/** GET /api/stores/:id/pos/products?q=: the search text is cut at this length; at most this many products come back. */
export const POS_SEARCH_MAX = 64;
export const POS_SEARCH_LIMIT = 20;

/** One variant in the counter search. stock is null when the variant does not track quantity. The price is for showing: the sale prices again. */
export interface PosCatalogVariant {
  variantId: string;
  title: string;
  sku: string | null;
  barcode: string | null;
  price: number;
  stock: number | null;
}

export interface PosCatalogProduct {
  productId: string;
  title: string;
  variants: PosCatalogVariant[];
}

/** Someone who can approve at the counter with a PIN: the owner or an active manager. pinSet says whether they have one; the PIN is never sent. */
export interface PosCounterApprover {
  id: string;
  name: string;
  role: 'owner' | 'manager';
  pinSet: boolean;
}

/** GET /api/stores/:id/pos/context. */
export interface PosCounterContext {
  /** The name printed on the receipt (the POS setting, else the store's name). */
  storeName: string;
  /** False when the store cannot sell now (not active or pending). */
  canSell: boolean;
  discountLimitPercent: number;
  tax: TaxSettings;
  approvers: PosCounterApprover[];
  /** The signed-in person's open shift, or null. */
  openShift: PosShift | null;
  /** pos.shifts.manage: the owner and a manager see every shift and sale of the store. */
  canManageShifts: boolean;
}
