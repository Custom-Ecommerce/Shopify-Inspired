import {
  POS_LINE_QTY_MAX,
  POS_PAYMENT_PROBLEM_MESSAGES,
  POS_PAYMENTS_MAX,
  POS_SALE_LINES_MAX,
  posDiscountAmount,
  posDiscountNeedsApproval,
  posPaymentSummary,
  type PosCatalogProduct,
  type PosCatalogVariant,
  type PosDiscount,
  type PosPayment,
  type PosSaleRequest,
  type PosSalePaymentMethod,
} from "@markaz/contracts/pos";
import { taxAmountOf, type TaxSettings } from "@markaz/contracts/tax";
import { formatRs } from "./format";

/**
 * Sprint 10 (S10-B4, EP-34.US04): the counter's cart. Pure: lines, quantities, the discount, the preview of the totals, split payments and the change, the
 * sale body, what is kept in the browser, and the one Idempotency-Key of a finish attempt. No React and no fetch. The server prices every line and checks
 * every rule again: the preview here only shows the cashier what the server will answer (the same contract helpers: posDiscountAmount, taxAmountOf,
 * posPaymentSummary).
 */

export interface CartLine {
  productId: string;
  variantId: string;
  title: string;
  variantTitle: string;
  sku: string | null;
  unitPrice: number;
  /** Units in stock, or null when the variant does not track quantity. */
  stock: number | null;
  qty: number;
}

export interface Cart {
  lines: CartLine[];
  discount: PosDiscount | null;
  customerPhone: string;
  payments: PosPayment[];
}

export const EMPTY_CART: Cart = Object.freeze({ lines: [], discount: null, customerPhone: "", payments: [] }) as Cart;

export const lineKey = (line: { productId: string; variantId: string }): string => `${line.productId}|${line.variantId}`;

/** The most of one line the cart allows: the stock when tracked, never above the per-line maximum. */
export const maxQtyOf = (line: { stock: number | null }): number => (line.stock === null ? POS_LINE_QTY_MAX : Math.min(POS_LINE_QTY_MAX, Math.max(0, line.stock)));

export const variantName = (variant: { title: string }): string => (variant.title && variant.title !== "Default" ? variant.title : "");

export type AddResult = { cart: Cart; added: boolean; problem: string | null };

/** Adds one unit of a variant (a scan, a tap). Same variant again: one more on its line. Out of stock or at the stock: refused with a message. */
export function addToCart(cart: Cart, product: Pick<PosCatalogProduct, "productId" | "title">, variant: PosCatalogVariant): AddResult {
  const key = lineKey({ productId: product.productId, variantId: variant.variantId });
  const existing = cart.lines.find((line) => lineKey(line) === key);
  if (variant.stock !== null && variant.stock <= 0) return { cart, added: false, problem: `${product.title} is out of stock.` };
  if (existing) {
    if (existing.qty >= maxQtyOf({ stock: variant.stock })) return { cart, added: false, problem: `Only ${maxQtyOf({ stock: variant.stock })} of ${product.title} in stock.` };
    return { cart: setQty({ ...cart, lines: cart.lines.map((line) => (lineKey(line) === key ? { ...line, stock: variant.stock, unitPrice: variant.price } : line)) }, key, existing.qty + 1), added: true, problem: null };
  }
  if (cart.lines.length >= POS_SALE_LINES_MAX) return { cart, added: false, problem: `A sale can have at most ${POS_SALE_LINES_MAX} lines.` };
  const line: CartLine = {
    productId: product.productId,
    variantId: variant.variantId,
    title: product.title,
    variantTitle: variantName(variant),
    sku: variant.sku,
    unitPrice: variant.price,
    stock: variant.stock,
    qty: 1,
  };
  return { cart: { ...cart, lines: [...cart.lines, line] }, added: true, problem: null };
}

/** Sets a line's quantity, kept between 1 and what the line allows; 0 or less removes the line. */
export function setQty(cart: Cart, key: string, qty: number): Cart {
  if (!Number.isFinite(qty) || qty <= 0) return removeLine(cart, key);
  return { ...cart, lines: cart.lines.map((line) => (lineKey(line) === key ? { ...line, qty: Math.max(1, Math.min(Math.floor(qty), maxQtyOf(line))) } : line)) };
}

export const removeLine = (cart: Cart, key: string): Cart => ({ ...cart, lines: cart.lines.filter((line) => lineKey(line) !== key) });

export const itemCount = (cart: Cart): number => cart.lines.reduce((sum, line) => sum + line.qty, 0);

export interface CartTotals {
  subtotal: number;
  discount: number;
  taxAmount: number;
  /** True when the tax is inside the prices (shown "included", not added). */
  taxIncluded: boolean;
  total: number;
}

/** The totals the server will compute: discount off the subtotal, tax on what is left (added only when exclusive), whole rupees. */
export function cartTotals(cart: Cart, tax: TaxSettings | null): CartTotals {
  const subtotal = cart.lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const discount = posDiscountAmount(subtotal, cart.discount);
  const after = Math.max(0, subtotal - discount);
  const rule = tax && tax.enabled ? tax : null;
  const taxAmount = taxAmountOf(after, rule);
  const added = rule !== null && rule.mode === "exclusive" ? taxAmount : 0;
  return { subtotal, discount, taxAmount, taxIncluded: rule !== null && rule.mode === "inclusive", total: Math.round(after + added) };
}

/** True when the discount is above the cashier limit: the finish asks for a manager PIN first. */
export const discountNeedsPin = (cart: Cart, limitPercent: number): boolean => {
  const subtotal = cart.lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  return posDiscountNeedsApproval(subtotal, posDiscountAmount(subtotal, cart.discount), limitPercent);
};

/** A typed discount: empty clears it; a percent is 0-100; an amount is whole rupees. Null when the text is not a whole number. */
export function parseDiscount(type: PosDiscount["type"], text: string): { discount: PosDiscount | null; problem: string | null } {
  const trimmed = text.trim();
  if (trimmed === "") return { discount: null, problem: null };
  if (!/^\d+$/.test(trimmed)) return { discount: null, problem: "Enter a whole number." };
  const value = Number(trimmed);
  if (type === "percent" && value > 100) return { discount: null, problem: "A percent discount is at most 100." };
  return { discount: value === 0 ? null : { type, value }, problem: null };
}

export const PAYMENT_METHOD_LABELS: Readonly<Record<PosSalePaymentMethod, string>> = {
  cash: "Cash",
  card: "Card",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  other: "Other",
};

/** Whole rupees from what the cashier typed (commas and "Rs" allowed); null when it is not a whole amount. */
export function parseRupees(text: string): number | null {
  const cleaned = text.replace(/rs\.?/i, "").replace(/[,\s]/g, "");
  if (cleaned === "" || !/^\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isSafeInteger(value) ? value : null;
}

/** The payments with an amount, as the sale sends them. Nothing typed at all: the whole total in cash (the common counter case). */
export function effectivePayments(cart: Cart, total: number): PosPayment[] {
  const typed = cart.payments.filter((p) => p.amount > 0);
  if (typed.length > 0) return typed.slice(0, POS_PAYMENTS_MAX);
  return total > 0 ? [{ method: "cash", amount: total }] : [];
}

export type PaymentState =
  | { ok: true; paid: number; change: number; due: 0 }
  | { ok: false; paid: number; due: number; message: string };

/** The paid sum, the change (from cash only), or what is still due, as posPaymentSummary rules it. */
export function paymentState(cart: Cart, total: number): PaymentState {
  const payments = effectivePayments(cart, total);
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  if (total <= 0 && payments.length === 0) return { ok: false, paid: 0, due: 0, message: "The total is zero." };
  const summary = posPaymentSummary(total, payments);
  if ("problem" in summary) return { ok: false, paid, due: Math.max(0, total - paid), message: POS_PAYMENT_PROBLEM_MESSAGES[summary.problem] };
  return { ok: true, paid: summary.paid, change: summary.change, due: 0 };
}

/** The sale body (no PIN: an approval is added only at the moment of sending, and never kept). */
export function saleBody(cart: Cart, total: number): PosSaleRequest {
  const body: PosSaleRequest = {
    lines: cart.lines.map((line) => ({ productId: line.productId, variantId: line.variantId, qty: line.qty })),
    payments: effectivePayments(cart, total),
  } as PosSaleRequest;
  if (cart.discount) body.discount = cart.discount;
  const phone = cart.customerPhone.trim();
  if (phone !== "") body.customerPhone = phone;
  return body;
}

// -------------------------------------------------------------------------------------------------------- the browser

/** The localStorage key of a cart: one per store and person, so two cashiers on one browser never see each other's cart. */
export const cartStorageKey = (storeId: string, userId: string): string => `markaz.pos.cart.${storeId}.${userId}`;

/** What is kept across a reload: the cart and a finish attempt whose answer never came (its key and body; never a PIN). */
export interface StoredCounter {
  v: 1;
  cart: Cart;
  pending: PendingAttempt | null;
}

export interface PendingAttempt {
  key: string;
  body: PosSaleRequest;
}

export function serializeCounter(cart: Cart, pending: PendingAttempt | null): string {
  const stored: StoredCounter = { v: 1, cart, pending: pending ? { key: pending.key, body: stripApproval(pending.body) } : null };
  return JSON.stringify(stored);
}

const stripApproval = (body: PosSaleRequest): PosSaleRequest => {
  const rest = { ...(body as PosSaleRequest & { approval?: unknown }) };
  delete rest.approval;
  return rest as PosSaleRequest;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function readLine(value: unknown): CartLine | null {
  if (!isRecord(value)) return null;
  const { productId, variantId, title, variantTitle, sku, unitPrice, stock, qty } = value;
  if (typeof productId !== "string" || typeof variantId !== "string" || typeof title !== "string") return null;
  if (typeof unitPrice !== "number" || !Number.isInteger(unitPrice) || unitPrice < 0) return null;
  if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > POS_LINE_QTY_MAX) return null;
  return {
    productId,
    variantId,
    title,
    variantTitle: typeof variantTitle === "string" ? variantTitle : "",
    sku: typeof sku === "string" ? sku : null,
    unitPrice,
    stock: typeof stock === "number" && Number.isInteger(stock) ? stock : null,
    qty,
  };
}

/** Reads a kept counter back. Anything broken or from another version is an empty cart: a reload never shows a half cart. */
export function parseCounter(text: string | null): { cart: Cart; pending: PendingAttempt | null } {
  const empty = { cart: EMPTY_CART, pending: null };
  if (!text) return empty;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return empty;
  }
  if (!isRecord(raw) || raw.v !== 1 || !isRecord(raw.cart)) return empty;
  const c = raw.cart;
  const lines = Array.isArray(c.lines) ? c.lines.map(readLine).filter((line): line is CartLine => line !== null).slice(0, POS_SALE_LINES_MAX) : [];
  const d = c.discount;
  const discount =
    isRecord(d) && (d.type === "percent" || d.type === "amount") && typeof d.value === "number" && Number.isInteger(d.value) && d.value > 0
      ? ({ type: d.type, value: d.value } as PosDiscount)
      : null;
  const payments = Array.isArray(c.payments)
    ? c.payments
        .filter((p): p is PosPayment => isRecord(p) && typeof p.method === "string" && p.method in PAYMENT_METHOD_LABELS && typeof p.amount === "number" && Number.isInteger(p.amount) && p.amount >= 0)
        .slice(0, POS_PAYMENTS_MAX)
    : [];
  const cart: Cart = { lines, discount, customerPhone: typeof c.customerPhone === "string" ? c.customerPhone.slice(0, 20) : "", payments };
  const p = raw.pending;
  const pending = isRecord(p) && typeof p.key === "string" && p.key.length >= 8 && isRecord(p.body) && Array.isArray(p.body.lines) ? { key: p.key, body: stripApproval(p.body as unknown as PosSaleRequest) } : null;
  return { cart, pending };
}

// ------------------------------------------------------------------------------------------------------ finish safety

/** A fresh Idempotency-Key for one finish attempt. */
export function newAttemptKey(random: () => string = () => crypto.randomUUID()): string {
  return `pos-${random()}`;
}

/**
 * The key to send: the pending attempt's when the body is the same sale (a retry, a double click, a lost answer), otherwise a new one. The server answers the
 * first sale again for the same key and body, so one cart can never make two sales.
 */
export function attemptFor(pending: PendingAttempt | null, body: PosSaleRequest, makeKey: () => string = newAttemptKey): PendingAttempt {
  if (pending && JSON.stringify(stripApproval(pending.body)) === JSON.stringify(stripApproval(body))) return pending;
  return { key: makeKey(), body: stripApproval(body) };
}

export interface FinishInput {
  online: boolean;
  busy: boolean;
  shiftOpen: boolean;
  cart: Cart;
  payment: PaymentState;
}

/** Why Finish is disabled, or null when it may be pressed. The network check comes first: the counter never sells offline (D-124). */
export function finishBlockedReason(input: FinishInput): string | null {
  if (!input.online) return "No internet connection. The cart is kept on this device; finish the sale when the connection is back.";
  if (input.busy) return "Saving the sale…";
  if (!input.shiftOpen) return "Open a shift before you sell.";
  if (input.cart.lines.length === 0) return "Scan or search a product to start a sale.";
  if (!input.payment.ok) return input.payment.message;
  return null;
}

/** The words for an answer of POST .../pos/sales that is not a sale. */
export function saleErrorText(status: number, code: string | null, message: string | null): string {
  if (status === 0) return "The connection dropped before the answer came. Press Finish again: the same sale is checked, never made twice.";
  if (code === "OUT_OF_STOCK") return message ?? "An item does not have enough stock.";
  if (code === "SHIFT_NOT_OPEN") return "Your shift is not open. Open a shift, then finish the sale.";
  if (code === "PIN_INVALID") return "That PIN is not right.";
  if (code === "PIN_LOCKED") return message ?? "Too many wrong PINs. Try again later.";
  if (code === "PIN_NOT_SET") return "This manager has not set a PIN yet.";
  if (code === "IDEMPOTENCY_CONFLICT") return "This sale changed while it was being saved. Check the recent sales before you sell again.";
  if (status === 403 && code === "POS_APPROVAL_REQUIRED") return "This discount needs a manager PIN.";
  if (status === 403) return message ?? "Your role cannot sell at the counter.";
  return message ?? "The sale could not be saved. Please try again.";
}

export const changeText = (change: number): string => `Change ${formatRs(change)}`;
