import { createHash, randomUUID } from 'node:crypto';
import mongoose, { Types } from 'mongoose';
import type { PosReceipt, PosRefundRequest, PosSaleRequest, PosSaleView, SellerReturn } from '@markaz/contracts';
import {
  ORDER_CHANNEL_PAYMENT_LABELS,
  POS_CHANNEL_FILTER,
  POS_ERROR_CODES,
  POS_PAYMENT_PROBLEM_MESSAGES,
  POS_SALE_ERROR_CODES,
  formatReceiptNumber,
  normalizePhoneE164,
  pakistanDayOf,
  posDiscountAmount,
  posDiscountNeedsApproval,
  posPaymentSummary,
  registerCodeOf,
  resolvePosSettings,
  returnLineKey,
  posReceiptText,
  posWhatsappUrl,
  toWholeRupees,
} from '@/lib/contracts';
import { HttpError, isDuplicateKeyError } from '@/lib/http';
import { restoreOrderStock, type RestoreLine } from '@/lib/order-stock';
import { approveWithManagerPin } from '@/lib/pos-pin';
import { RETURN_RESTOCK_REASON, markOrderReturnedIfAllBack } from '@/lib/return-actions';
import { completionOf, generateReturnNumber, refundCapOf, refundCapWithTax, toSellerReturn } from '@/lib/returns';
import { revalidateStoreProduct } from '@/lib/revalidate';
import { Order, PosReceiptCounter, PosShift, Product, Return, Store, User, writeAuditLog } from '@/lib/services';
import { readTax } from '@/lib/store-settings';
import { StorefrontHttpError } from '@/lib/storefront/errors';
import { generateOrderId } from '@/lib/storefront/order-id';
import { computeTotals } from '@/lib/storefront/pricing';
import { releaseAll, reserveStock, type Reservation } from '@/lib/storefront/stock';
import { canSupply, type CheckoutVariant } from '@/lib/storefront/variant';

/*
 * Sprint 10 (EP-34.US03, D-121, D-124): the counter. Prices and tax come from the server; money is whole rupees; a POS order writes no commission.
 *
 *   sale     one Idempotency-Key per sale (the order's unique {store, idempotencyKey}: a double click, a retry or a lost answer gives the SAME sale). The seller
 *            must have an open shift; the register is the shift's. Stock is taken with the online compare-and-set (reserveStock) under the POS product rule,
 *            so the last unit sold online and at the counter at the same time goes to one of them; a line that loses gives back what was taken, no order.
 *            The receipt number comes from an atomic counter per store and register (POS-TILL1-000123).
 *   void     the same Pakistan day only, with a manager PIN, before any refund: ONE compare-and-set cancels the order and sets stockRestoredAt, then the
 *            winner puts the stock back. Cash paid back comes out of the requester's open shift (voidShift).
 *   refund   with a manager PIN, through the return flow: a Return is written already received and refunded, its cap is the return flow's own
 *            (proportional discount and tax share; the return that completes the order takes the remainder, so partial refunds add up to the total).
 *            One refund at a time per sale (posRefundRevision compare-and-set). A cash refund names the requester's open shift (Return.posShift).
 */

type Row = Record<string, any>;

export interface PosActor {
  userId: string;
  userObjectId: Types.ObjectId;
  role: string;
}

const whole = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0);
const iso = (value: unknown): string | null => (value instanceof Date ? value.toISOString() : typeof value === 'string' && value !== '' ? value : null);
const ORDER_ID_ATTEMPTS = 5;
const RETURN_NUMBER_ATTEMPTS = 5;
export const POS_SALE_MOVEMENT = 'pos_sale';
export const POS_VOID_MOVEMENT = 'pos_void';

/** The products the counter may sell: published, not the sample, not in the trash, not taken down, and live at the POS (pos or both). */
export function posProductFilter(storeId: string): Record<string, unknown> {
  return { store: storeId, isPublished: true, isDemo: { $ne: true }, deletedAt: null, moderation: null, ...POS_CHANNEL_FILTER };
}

function isPosSellable(row: Row): boolean {
  const channels = row.channels;
  return row.isPublished === true && row.isDemo !== true && (row.deletedAt === null || row.deletedAt === undefined) && (row.moderation === null || row.moderation === undefined) && (channels === 'pos' || channels === 'both');
}

/** The audit actor, as auditActorOf writes it: seller:<id> for the owner, seller:<id>:<role> for a member. */
const actorOf = (actor: PosActor): string => 'seller:' + actor.userId + (actor.role === 'owner' ? '' : ':' + actor.role);

async function audit(action: string, storeId: string, actor: PosActor, details: Record<string, unknown>): Promise<void> {
  try {
    await writeAuditLog(action, 'store', storeId, actorOf(actor), { ...details, at: new Date().toISOString() });
  } catch (err) {
    console.error('[seller-backend] could not write the POS audit entry', err instanceof Error ? err.name : 'unknown');
  }
}

const saleNotFound = (): HttpError => new HttpError(404, 'Sale not found', POS_SALE_ERROR_CODES.SALE_NOT_FOUND);
const saleChanged = (): HttpError => new HttpError(409, 'This sale changed at the same time. Reload it and try again.', POS_SALE_ERROR_CODES.SALE_CHANGED);
const noShift = (): HttpError => new HttpError(409, 'Open a shift first: the cash goes in or out of your drawer.', POS_ERROR_CODES.SHIFT_NOT_OPEN);

/** The signed-in person's open shift in this store, or null. */
export async function openShiftOf(storeId: string, actor: PosActor): Promise<Row | null> {
  return (await PosShift.findOne({ store: storeId, cashier: actor.userObjectId, status: 'open' }).lean()) as unknown as Row | null;
}

/** The next receipt number of a register: ONE atomic $inc on the {store, registerCode} row (created on first use; a parallel creation retries). */
export async function nextReceiptNumber(storeId: string, register: string): Promise<string> {
  const registerCode = registerCodeOf(register);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const row = (await PosReceiptCounter.findOneAndUpdate({ store: storeId, registerCode }, { $inc: { seq: 1 } }, { new: true, upsert: true, setDefaultsOnInsert: true }).lean()) as unknown as Row | null;
      return formatReceiptNumber(registerCode, whole(row?.seq));
    } catch (err) {
      if (isDuplicateKeyError(err) && attempt < 3) continue;
      throw err;
    }
  }
}

/** A storefront stock error (409 OUT_OF_STOCK, 422 PRODUCT_UNAVAILABLE) as a seller route answers it. */
function asHttpError(err: unknown, field: string): unknown {
  if (err instanceof StorefrontHttpError) return new HttpError(err.status, err.message, err.code, field);
  return err;
}

// --------------------------------------------------------------------------------------------------------------- views

export function toPosSaleView(order: Row, refunded = 0): PosSaleView {
  return {
    id: String(order._id),
    orderId: String(order.orderId ?? ''),
    receiptNumber: String(order.receiptNumber ?? ''),
    status: String(order.status ?? ''),
    total: whole(order.total),
    cashierId: order.posCashier ? String(order.posCashier) : null,
    shiftId: order.posShift ? String(order.posShift) : null,
    register: String(order.posRegister ?? ''),
    createdAt: iso(order.createdAt) ?? new Date(0).toISOString(),
    voidedAt: iso(order.voidedAt),
    refunded,
  };
}

/** The receipt, built only from what the order stored at the sale (a reprint is the same receipt). */
export function toPosReceipt(order: Row, refunded = 0): PosReceipt {
  const snapshot = (order.posReceipt ?? {}) as Row;
  const items = Array.isArray(order.items) ? (order.items as Row[]) : [];
  const payments = Array.isArray(order.posPayments) ? (order.posPayments as Row[]) : [];
  const taxMode = order.taxMode === 'exclusive' || order.taxMode === 'inclusive' ? order.taxMode : null;
  return {
    receiptNumber: String(order.receiptNumber ?? ''),
    orderId: String(order.orderId ?? ''),
    saleId: String(order._id),
    storeName: String(snapshot.storeName ?? ''),
    header: typeof snapshot.header === 'string' ? snapshot.header : null,
    footer: typeof snapshot.footer === 'string' ? snapshot.footer : null,
    register: String(order.posRegister ?? ''),
    cashierName: String(snapshot.cashierName ?? ''),
    issuedAt: iso(order.createdAt) ?? new Date(0).toISOString(),
    lines: items.map((item) => ({
      title: String(item.productTitle ?? ''),
      variantTitle: typeof item.variantTitle === 'string' ? item.variantTitle : null,
      sku: typeof item.sku === 'string' ? item.sku : null,
      qty: whole(item.quantity),
      unitPrice: whole(item.unitPrice),
      lineTotal: whole(item.unitPrice) * whole(item.quantity),
    })),
    subtotal: whole(order.subtotal),
    discount: whole(order.discountAmount),
    taxLabel: taxMode === null ? null : String(order.taxLabel ?? 'Tax'),
    taxMode,
    taxRatePercent: typeof order.taxRatePercent === 'number' ? order.taxRatePercent : 0,
    taxAmount: whole(order.taxAmount),
    total: whole(order.total),
    payments: payments.map((p) => ({ method: p.method, label: (ORDER_CHANNEL_PAYMENT_LABELS as Record<string, string>)[String(p.method)] ?? String(p.method), amount: whole(p.amount) })),
    paid: whole(order.posPaid),
    change: whole(order.posChange),
    customerPhone: typeof order.phone === 'string' && order.phone !== '' ? order.phone : null,
    voided: order.voidedAt !== undefined && order.voidedAt !== null,
    refunded,
  };
}

/** The rupees refunded on a sale so far (its returns' running totals). */
async function refundedOf(storeId: string, orderId: unknown): Promise<number> {
  const rows = (await Return.find({ store: storeId, order: orderId }).select('refundAmount').lean()) as unknown as Row[];
  return rows.reduce((sum, row) => sum + whole(row.refundAmount), 0);
}

async function readSale(storeId: string, saleId: string): Promise<Row | null> {
  if (!mongoose.isValidObjectId(saleId)) return null;
  return (await Order.findOne({ _id: saleId, store: storeId, channel: 'pos' }).lean()) as unknown as Row | null;
}

export async function getSale(
  storeId: string,
  saleId: string,
): Promise<{ sale: PosSaleView; receipt: PosReceipt; share: { text: string; whatsappUrl: string } }> {
  const order = await readSale(storeId, saleId);
  if (!order) throw saleNotFound();
  const refunded = await refundedOf(storeId, order._id);
  const receipt = toPosReceipt(order, refunded);
  // The WhatsApp share (S10-B3 T02): the receipt as text and a wa.me link, built here so the portal and a later app share one wording.
  return { sale: toPosSaleView(order, refunded), receipt, share: { text: posReceiptText(receipt), whatsappUrl: posWhatsappUrl(receipt) } };
}

/** The counter sales a person may see: their own, or (seesAll) the store's. Newest first, at most 50; optionally one shift. */
export async function listSales(storeId: string, actor: PosActor, seesAll: boolean, shiftId: string | null): Promise<{ sales: PosSaleView[] }> {
  const filter: Row = { store: storeId, channel: 'pos' };
  if (!seesAll) filter.posCashier = actor.userObjectId;
  if (shiftId !== null) {
    if (!mongoose.isValidObjectId(shiftId)) return { sales: [] };
    filter.posShift = shiftId;
  }
  const rows = (await Order.find(filter).sort({ createdAt: -1 }).limit(50).lean()) as unknown as Row[];
  return { sales: rows.map((row) => toPosSaleView(row)) };
}

// ---------------------------------------------------------------------------------------------------------------- sale

interface PricedLine {
  productId: string;
  variantId: string;
  title: string;
  variantTitle: string;
  sku: string | null;
  unitPrice: number;
  qty: number;
}

/** Prices the lines from the catalog rows read now (the client's prices do not exist here). Same variant twice: the quantities are added. */
async function priceLines(storeId: string, lines: PosSaleRequest['lines']): Promise<PricedLine[]> {
  const ids = [...new Set(lines.map((line) => line.productId.toLowerCase()))];
  const rows = (await Product.find({ _id: { $in: ids }, store: storeId }).select('title variants isPublished isDemo deletedAt moderation channels').lean()) as unknown as Row[];
  const byId = new Map(rows.map((row) => [String(row._id).toLowerCase(), row]));
  const merged = new Map<string, PricedLine & { variant: CheckoutVariant; index: number }>();
  for (const [index, line] of lines.entries()) {
    const row = byId.get(line.productId.toLowerCase());
    if (!row) throw new HttpError(422, 'A product in the sale is not in this store.', 'UNKNOWN_PRODUCT', 'lines.' + index + '.productId');
    if (!isPosSellable(row)) throw new HttpError(422, row.title ? '"' + row.title + '" is not sold at the counter.' : 'A product is not sold at the counter.', 'PRODUCT_UNAVAILABLE', 'lines.' + index + '.productId');
    const variants = Array.isArray(row.variants) ? (row.variants as CheckoutVariant[]) : [];
    const variant = variants.find((candidate) => String(candidate._id).toLowerCase() === line.variantId.toLowerCase());
    if (!variant) throw new HttpError(422, 'A variant in the sale is not available.', 'UNKNOWN_VARIANT', 'lines.' + index + '.variantId');
    const unitPrice = toWholeRupees(variant.price);
    if (unitPrice === null) throw new HttpError(422, 'A product in the sale has no price.', 'UNKNOWN_PRODUCT', 'lines.' + index + '.productId');
    const key = line.productId.toLowerCase() + '|' + line.variantId.toLowerCase();
    const existing = merged.get(key);
    if (existing) {
      existing.qty += line.qty;
      continue;
    }
    merged.set(key, {
      productId: line.productId.toLowerCase(),
      variantId: String(variant._id).toLowerCase(),
      title: String(row.title ?? ''),
      variantTitle: String(variant.title ?? 'Default'),
      sku: variant.sku ?? null,
      unitPrice,
      qty: line.qty,
      variant,
      index,
    });
  }
  return [...merged.values()].map(({ variant, index, ...line }) => {
    if (!canSupply(variant, line.qty)) throw new HttpError(409, '"' + line.title + '" does not have ' + line.qty + ' in stock.', 'OUT_OF_STOCK', 'lines.' + index + '.qty');
    return line;
  });
}

/**
 * The fingerprint of a sale request: a reused Idempotency-Key with another body is refused. The approval is left out (S10-B4): it authorises the sale, it
 * is not part of it, and the counter never keeps a PIN, so a retry after a reload (without the PIN) must still answer the sale already made.
 */
export function saleFingerprint(body: PosSaleRequest): string {
  const { approval: _approval, ...sale } = body;
  void _approval;
  return createHash('sha256').update(JSON.stringify(sale)).digest('hex');
}

export interface SaleResult {
  order: Row;
  replayed: boolean;
}

async function insertSale(data: Row): Promise<Row> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const created = (await Order.create({ ...data, orderId: generateOrderId() })) as unknown as Row;
      return typeof created.toObject === 'function' ? created.toObject() : created;
    } catch (err) {
      const pattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern ?? {};
      if (isDuplicateKeyError(err) && 'orderId' in pattern && attempt < ORDER_ID_ATTEMPTS) continue;
      throw err;
    }
  }
}

function replayOf(existing: Row, fingerprint: string): SaleResult {
  if (existing.channel !== 'pos' || (existing.requestFingerprint && existing.requestFingerprint !== fingerprint)) {
    throw new HttpError(409, 'This Idempotency-Key was already used for another sale. Start a new sale.', POS_SALE_ERROR_CODES.IDEMPOTENCY_CONFLICT);
  }
  return { order: existing, replayed: true };
}

/**
 * Rings up a sale. The steps are the safety argument:
 *   1. The same Idempotency-Key (and the same body) returns the sale already made: no stock, no number, nothing twice.
 *   2. An open shift of the seller, the store, the catalog prices, the discount (a PIN above the cashier limit), the tax, the payments: all checked before
 *      anything is taken.
 *   3. Stock is taken line by line with the conditional write; a line that loses gives every taken unit back and the sale fails whole.
 *   4. The receipt number, then the order. A parallel request with the same key that saved first wins: this one gives its stock back and answers the winner.
 */
export async function createSale(storeId: string, actor: PosActor, body: PosSaleRequest, idempotencyKey: string, now: Date = new Date()): Promise<SaleResult> {
  const fingerprint = saleFingerprint(body);
  const existing = (await Order.findOne({ store: storeId, idempotencyKey }).lean()) as unknown as Row | null;
  if (existing) return replayOf(existing, fingerprint);

  const shift = await openShiftOf(storeId, actor);
  if (!shift) throw new HttpError(409, 'Open a shift before you sell.', POS_ERROR_CODES.SHIFT_NOT_OPEN);
  const store = (await Store.findById(storeId).select('name status storefront paymentSettings').lean()) as unknown as Row | null;
  if (!store) throw new HttpError(404, 'Store not found');
  if (store.status !== 'active' && store.status !== 'pending') throw new HttpError(403, 'This store cannot sell right now.', POS_SALE_ERROR_CODES.STORE_UNAVAILABLE);

  const lines = await priceLines(storeId, body.lines);
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const discount = posDiscountAmount(subtotal, body.discount ?? null);
  const settings = resolvePosSettings((store.paymentSettings ?? {}).pos);
  let discountApprover: string | null = null;
  if (posDiscountNeedsApproval(subtotal, discount, settings.cashierDiscountLimitPercent)) {
    if (!body.approval) {
      throw new HttpError(403, 'A discount above ' + settings.cashierDiscountLimitPercent + '% needs a manager PIN.', POS_SALE_ERROR_CODES.APPROVAL_REQUIRED, 'approval');
    }
    const approval = await approveWithManagerPin({
      storeId,
      approverId: body.approval.approverId,
      pin: body.approval.pin,
      action: 'discount_over_limit',
      requestedBy: { userId: actor.userId, role: actor.role },
      detail: { subtotal, discount, limitPercent: settings.cashierDiscountLimitPercent },
      now,
    });
    discountApprover = approval.approverId;
  }

  const tax = readTax(store.storefront);
  const totals = computeTotals(lines.map((line) => ({ unitPrice: line.unitPrice, qty: line.qty, deliveryCharge: 0 })), { deliveryRate: 0, freeDeliveryThreshold: null, tax }, discount);
  const total = whole(totals.total);
  const payment = posPaymentSummary(total, body.payments);
  if ('problem' in payment) {
    throw new HttpError(422, POS_PAYMENT_PROBLEM_MESSAGES[payment.problem], payment.problem === 'short' ? POS_SALE_ERROR_CODES.PAYMENT_SHORT : POS_SALE_ERROR_CODES.PAYMENT_INVALID, 'payments');
  }
  let phone: string | null = null;
  if (body.customerPhone) {
    phone = normalizePhoneE164(body.customerPhone);
    if (phone === null) throw new HttpError(400, 'Enter a Pakistani mobile number, such as 0300 1234567.', 'ACCOUNT_BODY_INVALID', 'customerPhone');
  }
  const user = (await User.findById(actor.userObjectId).select('name').lean()) as unknown as Row | null;
  const cashierName = typeof user?.name === 'string' && user.name.trim() !== '' ? user.name.trim().slice(0, 120) : 'Cashier';

  const orderObjectId = new Types.ObjectId().toHexString();
  const reserved: Reservation[] = [];
  const pageChanged = new Set<string>();
  try {
    for (const [index, line] of lines.entries()) {
      try {
        const taken = await reserveStock(storeId, line.productId, line.variantId, line.qty, orderObjectId, { filter: posProductFilter(storeId), reason: POS_SALE_MOVEMENT });
        reserved.push({ productId: line.productId, variantId: line.variantId, qty: line.qty, deducted: taken.deducted });
        if (taken.pageChanged) pageChanged.add(line.productId);
      } catch (err) {
        throw asHttpError(err, 'lines.' + index + '.qty');
      }
    }
  } catch (err) {
    await releaseAll(storeId, reserved, orderObjectId);
    throw err;
  }

  try {
    const receiptNumber = await nextReceiptNumber(storeId, String(shift.register));
    const order = await insertSale({
      _id: orderObjectId,
      store: storeId,
      orderGroupId: randomUUID(),
      idempotencyKey,
      requestFingerprint: fingerprint,
      channel: 'pos',
      posShift: shift._id,
      status: 'delivered',
      paymentMethod: payment.primaryMethod,
      paymentStatus: 'paid',
      paidAt: now,
      confirmationStatus: 'not_required',
      phone,
      ...(phone === null ? {} : { phoneKey: phone }),
      items: lines.map((line, i) => ({
        productId: line.productId,
        variantId: line.variantId,
        productTitle: line.title,
        variantTitle: line.variantTitle,
        sku: line.sku,
        unitPrice: line.unitPrice,
        quantity: line.qty,
        stockDeducted: reserved[i]!.deducted,
      })),
      subtotal: whole(totals.subtotal),
      deliveryCharges: 0,
      total,
      ...(totals.taxMode ? { taxAmount: whole(totals.taxAmount), taxMode: totals.taxMode, taxRatePercent: tax?.enabled ? tax.ratePercent : 0, taxLabel: totals.taxLabel ?? null } : {}),
      ...(discount > 0 ? { discountAmount: discount } : {}),
      statusHistory: [{ from: 'pending', to: 'delivered', by: actor.userObjectId, at: now, note: 'Sold at the counter', kind: 'status' }],
      receiptNumber,
      posRegister: String(shift.register),
      posCashier: actor.userObjectId,
      posPayments: body.payments.map((p) => ({ method: p.method, amount: p.amount })),
      posPaid: payment.paid,
      posChange: payment.change,
      posCashNet: payment.cashNet,
      posReceipt: {
        storeName: (settings.receiptStoreName ?? String(store.name ?? '')).slice(0, 120) || 'Store',
        header: settings.receiptHeader,
        footer: settings.receiptFooter,
        cashierName,
      },
      ...(discountApprover === null ? {} : { posDiscountApprovedBy: discountApprover }),
      createdAt: now,
    });
    for (const productId of pageChanged) revalidateStoreProduct(storeId, productId);
    await audit('pos.sale', storeId, actor, {
      orderId: order.orderId,
      receiptNumber,
      shiftId: String(shift._id),
      total,
      discount,
      ...(discountApprover === null ? {} : { discountApprovedBy: discountApprover }),
    });
    return { order, replayed: false };
  } catch (err) {
    await releaseAll(storeId, reserved, orderObjectId);
    const pattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern ?? {};
    if (isDuplicateKeyError(err) && 'idempotencyKey' in pattern) {
      const winner = (await Order.findOne({ store: storeId, idempotencyKey }).lean()) as unknown as Row | null;
      if (winner) return replayOf(winner, fingerprint);
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------------------------------------------- void

/** The same-day void (manager PIN). 409 POS_VOID_NOT_ALLOWED: not today, already voided, refunded, returned. */
export async function voidSale(storeId: string, actor: PosActor, saleId: string, body: { approval: { approverId: string; pin: string }; reason: string }, now: Date = new Date()): Promise<{ sale: PosSaleView; receipt: PosReceipt }> {
  const order = await readSale(storeId, saleId);
  if (!order) throw saleNotFound();
  if (order.voidedAt || order.status === 'cancelled') throw new HttpError(409, 'This sale is already void.', POS_SALE_ERROR_CODES.VOID_NOT_ALLOWED);
  if (order.status !== 'delivered') throw new HttpError(409, 'This sale cannot be voided any more. Use a refund.', POS_SALE_ERROR_CODES.VOID_NOT_ALLOWED);
  if (pakistanDayOf(new Date(order.createdAt)) !== pakistanDayOf(now)) throw new HttpError(409, 'Only today\'s sales can be voided. Use a refund.', POS_SALE_ERROR_CODES.VOID_NOT_ALLOWED);
  if (whole(order.posRefundRevision) > 0 || (await Return.exists({ store: storeId, order: order._id }))) {
    throw new HttpError(409, 'This sale has a refund, so it cannot be voided.', POS_SALE_ERROR_CODES.VOID_NOT_ALLOWED);
  }
  const cash = whole(order.posCashNet);
  const shift = cash > 0 ? await openShiftOf(storeId, actor) : null;
  if (cash > 0 && !shift) throw noShift();

  const approval = await approveWithManagerPin({
    storeId,
    approverId: body.approval.approverId,
    pin: body.approval.pin,
    action: 'void',
    requestedBy: { userId: actor.userId, role: actor.role },
    detail: { orderId: order.orderId, receiptNumber: order.receiptNumber, total: whole(order.total) },
    now,
  });

  const voided = (await Order.findOneAndUpdate(
    { _id: order._id, store: storeId, channel: 'pos', status: 'delivered', voidedAt: { $exists: false }, stockRestoredAt: { $exists: false }, posRefundRevision: { $in: [null, 0] } },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: now,
        cancelReason: 'Voided at the counter: ' + body.reason,
        stockRestoredAt: now,
        voidedAt: now,
        voidedBy: actor.userObjectId,
        voidApprovedBy: approval.approverId,
        voidReason: body.reason,
        ...(shift ? { voidShift: shift._id } : {}),
      },
      $push: { statusHistory: { from: 'delivered', to: 'cancelled', by: actor.userObjectId, at: now, note: 'Voided at the counter', kind: 'status' } },
    },
    { new: true, runValidators: true },
  ).lean()) as unknown as Row | null;
  if (!voided) throw saleChanged();

  // Only the winner of the compare-and-set gets here: the stock goes back once.
  const stockRestore = await restoreOrderStock(storeId, String(order._id), actor.userObjectId, (voided.items ?? []) as RestoreLine[], POS_VOID_MOVEMENT);
  await audit('pos.sale.void', storeId, actor, {
    orderId: order.orderId,
    receiptNumber: order.receiptNumber,
    total: whole(order.total),
    cash,
    approvedBy: approval.approverId,
    approverRole: approval.approverRole,
    ...(shift ? { shiftId: String(shift._id) } : {}),
    restocked: stockRestore.restored.length,
  });
  return { sale: toPosSaleView(voided), receipt: toPosReceipt(voided) };
}

// -------------------------------------------------------------------------------------------------------------- refund

export interface PosRefundResult {
  refund: SellerReturn;
  amount: number;
  sale: PosSaleView;
  receipt: PosReceipt;
}

/** A counter refund through the return flow (manager PIN). The amount is the return flow's cap: the server's, never the client's. */
export async function refundSale(storeId: string, actor: PosActor, saleId: string, body: PosRefundRequest, now: Date = new Date()): Promise<PosRefundResult> {
  const order = await readSale(storeId, saleId);
  if (!order) throw saleNotFound();
  if (order.status !== 'delivered') {
    throw new HttpError(409, order.status === 'returned' ? 'Everything on this sale was already refunded.' : 'This sale was voided.', POS_SALE_ERROR_CODES.REFUND_INVALID);
  }

  const siblings = (await Return.find({ store: storeId, order: order._id }).lean()) as unknown as Row[];
  const sold = new Map<string, Row>();
  for (const item of Array.isArray(order.items) ? (order.items as Row[]) : []) sold.set(returnLineKey({ productId: String(item.productId), variantId: String(item.variantId) }), item);
  const back = new Map<string, number>();
  for (const sibling of siblings) {
    if (sibling.status === 'rejected') continue;
    for (const entry of Array.isArray(sibling.received) ? (sibling.received as Row[]) : []) {
      const key = returnLineKey({ productId: String(entry.productId), variantId: String(entry.variantId) });
      back.set(key, (back.get(key) ?? 0) + whole(entry.quantity));
    }
  }
  const seen = new Set<string>();
  for (const [index, item] of body.items.entries()) {
    const key = returnLineKey({ productId: item.productId.toLowerCase(), variantId: item.variantId.toLowerCase() });
    if (seen.has(key)) throw new HttpError(400, 'Each item can be listed once.', 'ACCOUNT_BODY_INVALID', 'items.' + index + '.productId');
    seen.add(key);
    const line = sold.get(key);
    if (!line) throw new HttpError(400, 'This item is not on the sale.', 'ACCOUNT_BODY_INVALID', 'items.' + index + '.productId');
    const left = whole(line.quantity) - (back.get(key) ?? 0);
    if (item.quantity > left) {
      throw new HttpError(422, left === 0 ? 'This item was already refunded.' : 'At most ' + left + ' of this item can still be refunded.', POS_SALE_ERROR_CODES.REFUND_INVALID, 'items.' + index + '.quantity');
    }
  }
  const shift = body.method === 'cash' ? await openShiftOf(storeId, actor) : null;
  if (body.method === 'cash' && !shift) throw noShift();

  const approval = await approveWithManagerPin({
    storeId,
    approverId: body.approval.approverId,
    pin: body.approval.pin,
    action: 'refund',
    requestedBy: { userId: actor.userId, role: actor.role },
    detail: { orderId: order.orderId, receiptNumber: order.receiptNumber, lines: body.items.length },
    now,
  });

  // One refund at a time per sale: the second of two parallel refunds finds the revision moved.
  const revision = whole(order.posRefundRevision);
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, store: storeId, channel: 'pos', status: 'delivered', posRefundRevision: revision === 0 ? { $in: [null, 0] } : revision },
    { $set: { posRefundRevision: revision + 1 } },
    { new: true },
  ).lean();
  if (!claimed) throw saleChanged();

  const returnId = new Types.ObjectId();
  const items = body.items.map((item) => {
    const line = sold.get(returnLineKey({ productId: item.productId.toLowerCase(), variantId: item.variantId.toLowerCase() }))!;
    return { productId: String(line.productId), variantId: String(line.variantId), productTitle: String(line.productTitle ?? ''), variantTitle: String(line.variantTitle ?? 'Default'), quantity: item.quantity, unitPrice: whole(line.unitPrice) };
  });
  const received = body.items.map((item, i) => ({ productId: items[i]!.productId, variantId: items[i]!.variantId, quantity: item.quantity, restock: item.restock }));
  const draft: Row = { _id: returnId, status: 'received', items, received, receivedAt: now };
  // The return flow's own cap: the paid value of what came back (discount share), plus its share of the tax; the one that completes the order takes the rest.
  const counted = siblings.filter((s) => s.status === 'received' || s.status === 'refunded');
  const completion = completionOf(draft, counted, order);
  const base = refundCapOf(draft, order, completion.completes ? completion.earlierBase : null) ?? 0;
  const amount = refundCapWithTax(order, base, completion.earlierBase) ?? 0;

  const doc: Row = {
    _id: returnId,
    order: order._id,
    store: storeId,
    reason: body.reason,
    reasonCode: body.reason,
    description: 'Refunded at the counter',
    status: 'refunded',
    refundAmount: amount,
    refunds: amount > 0 ? [{ amount, method: body.method, reference: order.receiptNumber ?? null, at: now, by: actor.userObjectId }] : [],
    orderNumber: String(order.orderId ?? ''),
    ...(typeof order.phoneKey === 'string' ? { contactPhone: order.phoneKey } : {}),
    items,
    received,
    receivedAt: now,
    resolvedAt: now,
    ...(shift && amount > 0 ? { posShift: shift._id } : {}),
  };
  let created: Row | null = null;
  for (let attempt = 1; created === null; attempt += 1) {
    try {
      const saved = (await Return.create({ ...doc, returnNumber: generateReturnNumber() })) as unknown as Row;
      created = typeof saved.toObject === 'function' ? saved.toObject() : saved;
    } catch (err) {
      if (isDuplicateKeyError(err) && attempt < RETURN_NUMBER_ATTEMPTS) continue;
      throw err;
    }
  }
  const saved = created as Row;

  const restockLines: RestoreLine[] = received
    .filter((entry) => entry.restock)
    .map((entry) => {
      const line = sold.get(returnLineKey(entry))!;
      return {
        productId: entry.productId,
        variantId: entry.variantId,
        productTitle: String(line.productTitle ?? ''),
        variantTitle: String(line.variantTitle ?? ''),
        sku: typeof line.sku === 'string' ? line.sku : null,
        quantity: entry.quantity,
        stockDeducted: typeof line.stockDeducted === 'boolean' ? line.stockDeducted : undefined,
      } as RestoreLine;
    });
  const stockRestore = restockLines.length === 0 ? { restored: [], skipped: [], failed: [] } : await restoreOrderStock(storeId, String(order._id), actor.userObjectId, restockLines, RETURN_RESTOCK_REASON);
  // Everything back: the order moves delivered -> returned (the return flow's own rule). A POS order writes no commission, so there is nothing to reverse.
  await markOrderReturnedIfAllBack(storeId, order, { userObjectId: actor.userObjectId, auditActor: actorOf(actor) });

  await audit('pos.sale.refund', storeId, actor, {
    orderId: order.orderId,
    receiptNumber: order.receiptNumber,
    returnNumber: saved.returnNumber,
    amount,
    method: body.method,
    approvedBy: approval.approverId,
    approverRole: approval.approverRole,
    ...(saved.posShift ? { shiftId: String(saved.posShift) } : {}),
    restocked: stockRestore.restored.length,
  });
  const latest = ((await Order.findOne({ _id: order._id, store: storeId }).lean()) as unknown as Row | null) ?? order;
  const refunded = await refundedOf(storeId, order._id);
  return { refund: toSellerReturn(saved, { refundCap: amount, paymentMethod: typeof order.paymentMethod === 'string' ? order.paymentMethod : null }), amount, sale: toPosSaleView(latest, refunded), receipt: toPosReceipt(latest, refunded) };
}
