import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

/** Same option set as @markaz/contracts STOREFRONT_PAYMENT_METHODS. Keep them identical. */
export const ORDER_PAYMENT_METHODS = ['cod', 'card'] as const;
export type OrderPaymentMethod = (typeof ORDER_PAYMENT_METHODS)[number];
/** Sprint 10 (EP-34.US01.T03): how a POS (counter) sale was paid. ORDER_PAYMENT_METHODS above stay the online methods. */
export const POS_ORDER_PAYMENT_METHODS = ['cash', 'card', 'jazzcash', 'easypaisa', 'other'] as const;
export type PosOrderPaymentMethod = (typeof POS_ORDER_PAYMENT_METHODS)[number];
/** Sprint 10: the channel an order came from. Missing (every order before Sprint 10) reads as 'online'. */
export const ORDER_CHANNEL_VALUES = ['online', 'pos'] as const;
export type OrderChannelValue = (typeof ORDER_CHANNEL_VALUES)[number];

/** A stored payment method must belong to the order's channel: cod/card online, the POS methods at the counter. Missing is allowed (old orders). */
function paymentMethodFitsChannel(this: { channel?: unknown }, value: unknown): boolean {
  if (value === null || value === undefined) return true;
  const allowed: readonly string[] = this.channel === 'pos' ? POS_ORDER_PAYMENT_METHODS : ORDER_PAYMENT_METHODS;
  return typeof value === 'string' && allowed.includes(value);
}

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'dispatched',
  'delivered',
  'cancelled',
  'returned',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** collected is cash on delivery (EP-02 US07), paid is a card payment (D-082). An order with no paymentStatus (before EP-02) reads as unpaid. */
export const ORDER_PAYMENT_STATUSES = ['unpaid', 'collected', 'paid'] as const;
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number];

/** What a history entry records (EP-02 OB-5a). Same values as ORDER_HISTORY_KINDS in @markaz/contracts. */
export const ORDER_HISTORY_KINDS = ['status', 'tracking', 'payment', 'stock'] as const;
export type OrderHistoryKind = (typeof ORDER_HISTORY_KINDS)[number];

/**
 * Sprint 5 EP-11 (D-107): phone confirmation of a cash-on-delivery order. Same values as CONFIRMATION_STATUSES, RISK_FLAGS and
 * CONFIRMATION_LOG_RESULTS in @markaz/contracts. Keep them identical. An order written before this existed has none of the fields
 * and reads as not_required.
 */
export const ORDER_CONFIRMATION_STATUSES = ['not_required', 'unconfirmed', 'confirmed', 'unreachable'] as const;
export type OrderConfirmationStatus = (typeof ORDER_CONFIRMATION_STATUSES)[number];
export const ORDER_CONFIRMATION_LOG_RESULTS = ['confirmed', 'unreachable', 'cancelled'] as const;
export type OrderConfirmationLogResult = (typeof ORDER_CONFIRMATION_LOG_RESULTS)[number];
export const ORDER_RISK_FLAGS = ['high_value', 'flagged_city', 'repeat_returns', 'new_customer'] as const;
export type OrderRiskFlag = (typeof ORDER_RISK_FLAGS)[number];
export const ORDER_CONFIRMATION_NOTE_MAX = 200;
export const ORDER_CONFIRMATION_LOG_MAX = 20;

/** Field limits shared with the routes that will write these fields (EP-02 OB-2..OB-5). */
export const ORDER_NOTE_MAX = 1000;
export const ORDER_STATUS_NOTE_MAX = 500;
export const ORDER_CANCEL_REASON_MAX = 500;
export const ORDER_COURIER_MAX = 60;
export const ORDER_TRACKING_NUMBER_MAX = 64;
export const ORDER_TRACKING_URL_MAX = 500;

/**
 * Collection: orders (apps/admin/src/collections/Orders.ts).
 *
 * Part 7 adds what a storefront checkout writes: the customer (name, phone, address, city), the payment
 * method, an order group, and the idempotency key that makes a retried submission return the first order
 * instead of creating a second one.
 *
 * Every Part 7 field is optional at the schema level: orders written before it (analytics and the dashboard
 * read them) have none of these, and they must keep loading. The storefront route always sets them.
 */
export interface IOrderLine {
  productId: string;
  variantId: string;
  productTitle: string;
  /** "Default" for a product with no options. */
  variantTitle: string;
  sku?: string | null;
  unitPrice: number;
  quantity: number;
  /**
   * EP-02 (D-066): true when placement really took the units from stock, false when the variant did not track quantity.
   * Missing on orders placed before the flag existed. Cancel restores only what was taken.
   */
  stockDeducted?: boolean;
}

/** Sprint 10 (S10-B3): one payment of a counter sale. */
export interface IPosOrderPayment {
  method: PosOrderPaymentMethod;
  amount: number;
}

/** Sprint 10 (S10-B3): what the receipt printed, kept so a reprint is the same receipt. */
export interface IPosReceiptSnapshot {
  storeName: string;
  header?: string | null;
  footer?: string | null;
  cashierName: string;
}

/** One status change (EP-02 US02). A tracking-number edit after dispatch is recorded as from = to = dispatched. */
export interface IOrderStatusChange {
  from: OrderStatus;
  to: OrderStatus;
  /** The user who made the change. Null for a system actor, such as a Stripe event. */
  by: Types.ObjectId | null;
  at: Date;
  note?: string | null;
  /** Written by newer code only. Older entries have none, and the timeline derives it from the entry. */
  kind?: OrderHistoryKind;
}

/** One phone confirmation decision (Sprint 5 EP-11). The note is the seller's own text and never reaches the storefront or the audit log. */
export interface IOrderConfirmationEntry {
  at: Date;
  by: Types.ObjectId | null;
  result: OrderConfirmationLogResult;
  note?: string | null;
}

/** An internal seller note (EP-02 US06). Never shown to the customer. */
export interface IOrderNote {
  text: string;
  by: Types.ObjectId;
  at: Date;
}

export interface IOrder extends Document {
  store: Types.ObjectId;
  orderId: string;
  /** Groups the orders one checkout produced. One per order until multi-store carts exist. */
  orderGroupId?: string | null;
  /** Client-generated per checkout attempt. Unique within a store. */
  idempotencyKey?: string | null;
  /** Hash of the request that created the order, so a reused key with a different body is detectable. */
  requestFingerprint?: string | null;
  status: (typeof ORDER_STATUSES)[number];
  /** Sprint 10 (D-121): 'online' or 'pos'. Optional so an old order loads; missing reads as 'online'. A POS order writes no commission. */
  channel?: OrderChannelValue;
  /** Sprint 10 (EP-34.US02.T04): the cash shift a POS order was rung up in. Missing on every online order. */
  posShift?: Types.ObjectId;
  /** Sprint 10 (EP-34.US03, S10-B3): the counter sale. Every field is optional and missing on online orders. Money is whole rupees. */
  /** POS-<register code>-<sequence>, from an atomic counter per store and register. Unique in a store. */
  receiptNumber?: string;
  posRegister?: string;
  posCashier?: Types.ObjectId;
  /** The split payments; paymentMethod holds the one that paid the most. */
  posPayments?: IPosOrderPayment[];
  posPaid?: number;
  posChange?: number;
  /** The cash that stayed in the drawer (cash given minus change): what the shift counts. */
  posCashNet?: number;
  /** The receipt as printed: the store name, header and footer and the cashier's name at the time of the sale. */
  posReceipt?: IPosReceiptSnapshot;
  /** Who approved a discount above the cashier limit. */
  posDiscountApprovedBy?: Types.ObjectId;
  /** A same-day void (manager PIN): the order is cancelled and its stock goes back. voidShift is the shift whose drawer paid the cash back. */
  voidedAt?: Date;
  voidedBy?: Types.ObjectId;
  voidApprovedBy?: Types.ObjectId;
  voidReason?: string;
  voidShift?: Types.ObjectId;
  /** The compare-and-set counter of counter refunds: one refund at a time per sale. */
  posRefundRevision?: number;
  paymentMethod?: OrderPaymentMethod | PosOrderPaymentMethod | null;
  customerName?: string | null;
  /** E.164 for storefront orders. Older orders may hold a local format. */
  phone?: string | null;
  /**
   * Sprint 5 EP-10 (D-108): the phone in the one normalized form, +923xxxxxxxxx, written at order creation and by
   * scripts/backfill-order-phone-key.mjs for older orders. Absent when the phone is missing or not a Pakistani mobile. The
   * seller's customers are grouped by it. phone itself is never rewritten.
   */
  phoneKey?: string | null;
  address?: string | null;
  city?: string | null;
  /** Optional, from checkout. Null on every order written before EP-03. */
  customerEmail?: string | null;
  /** The shopper's own note from checkout. Not the seller's internal notes below. */
  customerNote?: string | null;
  /** A WhatsApp number that differs from the phone. Null means the phone is used. */
  customerWhatsapp?: string | null;
  /**
   * Sprint 5 EP-11 (D-107): set at order creation from the store's confirmation mode and the risk rules. A card order is never
   * unconfirmed. Absent on older orders, which read as not_required. A dispatch is refused while this is unconfirmed.
   */
  confirmationStatus?: OrderConfirmationStatus;
  /** The seller's decisions, oldest first, at most ORDER_CONFIRMATION_LOG_MAX. */
  confirmationLog?: IOrderConfirmationEntry[];
  /** Why the order was flagged at checkout. Flags never reject an order. */
  riskFlags?: OrderRiskFlag[];
  items: IOrderLine[];
  subtotal: number;
  deliveryCharges: number;
  total: number;
  /**
   * Sprint 8 (S8-B1, D-118): the tax the order was placed with, a snapshot (a later change of the store's tax never rewrites it). Whole rupees.
   * Exclusive: taxAmount is inside `total`. Inclusive: it is already inside the prices and `total` is unchanged. An order from before tax has none of
   * these fields and reads as tax 0. The commission base is (subtotal - discountAmount) and never includes tax (D-089).
   */
  taxAmount?: number;
  taxMode?: 'exclusive' | 'inclusive' | null;
  taxRatePercent?: number;
  taxLabel?: string | null;
  /** The code used, and what it took off the subtotal (D-080). One code per order. */
  discountCode?: string | null;
  discountAmount?: number;
  /** The rule as it stood when the order was placed, so later edits or an archive do not rewrite this order. */
  discountSnapshot?: { discountId: string; type: string; value: number; minOrderAmount: number | null } | null;
  /** Set once, in the same compare-and-set that cancels the order, so its discount use goes back exactly once (A-017). */
  discountRestoredAt?: Date;
  /*
   * EP-02 fields. All have defaults, so an order written before EP-02 still loads: a hydrated document gets the
   * defaults, while a .lean() read simply lacks the field and must treat it as the default (no history, no notes,
   * unpaid, no courier).
   */
  /** Every status change, oldest first as written; the UI shows it newest first. */
  statusHistory: IOrderStatusChange[];
  courier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  paymentStatus: OrderPaymentStatus;
  collectedAt?: Date | null;
  collectedAmount?: number | null;
  /** When a card payment was received. */
  paidAt?: Date | null;
  /** The order's one Stripe Checkout Session. */
  stripeSessionId?: string | null;
  /** When that session stops being payable. */
  stripeSessionExpiresAt?: Date | null;
  /** Internal seller notes. Never part of a storefront response. */
  notes: IOrderNote[];
  cancelledAt?: Date | null;
  cancelReason?: string | null;
  /** Set once, in the same compare-and-set that cancels the order, so its stock goes back exactly once (D-066). */
  stockRestoredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrderStatusChangeSchema = new Schema<IOrderStatusChange>(
  {
    from: { type: String, required: true, enum: [...ORDER_STATUSES] },
    to: { type: String, required: true, enum: [...ORDER_STATUSES] },
    // Null for a system actor.
    by: { type: Schema.Types.ObjectId, default: null },
    at: { type: Date, required: true, default: () => new Date() },
    note: { type: String, trim: true, maxlength: ORDER_STATUS_NOTE_MAX, default: null },
    // No default: a missing kind means the entry predates it.
    kind: { type: String, enum: [...ORDER_HISTORY_KINDS] },
  },
  { _id: false },
);

const OrderConfirmationEntrySchema = new Schema<IOrderConfirmationEntry>(
  {
    at: { type: Date, required: true, default: () => new Date() },
    by: { type: Schema.Types.ObjectId, default: null },
    result: { type: String, required: true, enum: [...ORDER_CONFIRMATION_LOG_RESULTS] },
    note: { type: String, trim: true, maxlength: ORDER_CONFIRMATION_NOTE_MAX, default: null },
  },
  { _id: false },
);

const OrderNoteSchema = new Schema<IOrderNote>({
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: ORDER_NOTE_MAX },
  by: { type: Schema.Types.ObjectId, required: true },
  at: { type: Date, required: true, default: () => new Date() },
});

const OrderSchema = new Schema<IOrder>(
  {
    store: { type: Schema.Types.ObjectId, required: true, index: true },
    orderId: { type: String, required: true },
    orderGroupId: { type: String, default: null },
    idempotencyKey: { type: String, trim: true, minlength: 8, maxlength: 128, default: undefined },
    requestFingerprint: { type: String, default: undefined },
    status: {
      type: String,
      required: true,
      enum: [...ORDER_STATUSES],
      default: 'pending',
    },
    channel: { type: String, enum: [...ORDER_CHANNEL_VALUES], default: undefined },
    posShift: { type: Schema.Types.ObjectId, ref: 'PosShift', default: undefined },
    // Sprint 10 (S10-B3): the counter sale. No defaults: an online order has none of these.
    receiptNumber: { type: String, trim: true, maxlength: 40 },
    posRegister: { type: String, trim: true, maxlength: 40 },
    posCashier: { type: Schema.Types.ObjectId },
    posPayments: {
      type: [
        new Schema<IPosOrderPayment>(
          {
            method: { type: String, required: true, enum: [...POS_ORDER_PAYMENT_METHODS] },
            amount: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'must be whole rupees' } },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
    posPaid: { type: Number, min: 0, validate: { validator: Number.isInteger, message: 'must be whole rupees' } },
    posChange: { type: Number, min: 0, validate: { validator: Number.isInteger, message: 'must be whole rupees' } },
    posCashNet: { type: Number, min: 0, validate: { validator: Number.isInteger, message: 'must be whole rupees' } },
    posReceipt: {
      type: new Schema<IPosReceiptSnapshot>(
        {
          storeName: { type: String, required: true, maxlength: 120 },
          header: { type: String, maxlength: 200, default: null },
          footer: { type: String, maxlength: 200, default: null },
          cashierName: { type: String, required: true, maxlength: 120 },
        },
        { _id: false },
      ),
      default: undefined,
    },
    posDiscountApprovedBy: { type: Schema.Types.ObjectId },
    voidedAt: { type: Date },
    voidedBy: { type: Schema.Types.ObjectId },
    voidApprovedBy: { type: Schema.Types.ObjectId },
    voidReason: { type: String, trim: true, maxlength: 200 },
    voidShift: { type: Schema.Types.ObjectId },
    posRefundRevision: { type: Number, min: 0 },
    paymentMethod: {
      type: String,
      enum: [...new Set<string>([...ORDER_PAYMENT_METHODS, ...POS_ORDER_PAYMENT_METHODS])],
      default: undefined,
      validate: { validator: paymentMethodFitsChannel, message: 'this payment method does not belong to the order channel' },
    },
    customerName: { type: String, trim: true, maxlength: 80, default: null },
    phone: { type: String, trim: true, maxlength: 32, default: null },
    // No default: an order with no normalizable phone has no key, and the backfill filter looks for it to be absent.
    phoneKey: { type: String, trim: true, maxlength: 16 },
    address: { type: String, trim: true, maxlength: 300, default: null },
    city: { type: String, trim: true, maxlength: 60, default: null },
    customerEmail: { type: String, trim: true, maxlength: 254, default: null },
    customerNote: { type: String, trim: true, maxlength: 500, default: null },
    customerWhatsapp: { type: String, trim: true, maxlength: 32, default: null },
    // Sprint 5 EP-11. No defaults: an order written before these fields has none, and the unconfirmed filter and the dispatch
    // check read the stored value only. The route that creates an order sets them explicitly.
    confirmationStatus: { type: String, enum: [...ORDER_CONFIRMATION_STATUSES] },
    confirmationLog: {
      type: [OrderConfirmationEntrySchema],
      default: undefined,
      validate: { validator: (value: unknown[]) => value.length <= ORDER_CONFIRMATION_LOG_MAX, message: 'at most ' + ORDER_CONFIRMATION_LOG_MAX + ' entries' },
    },
    riskFlags: { type: [{ type: String, enum: [...ORDER_RISK_FLAGS] }], default: undefined },
    items: {
      type: [
        {
          productId: { type: String, required: true },
          variantId: { type: String, required: true },
          productTitle: { type: String, required: true },
          variantTitle: { type: String, required: true },
          sku: { type: String, default: null },
          unitPrice: { type: Number, required: true, min: 0 },
          quantity: { type: Number, required: true, min: 1 },
          // No default: a missing flag means the order predates it (D-066).
          stockDeducted: { type: Boolean },
        },
      ],
      default: [],
    },
    subtotal: { type: Number, min: 0, default: 0 },
    deliveryCharges: { type: Number, min: 0, default: 0 },
    total: { type: Number, min: 0, default: 0 },
    // Sprint 8 (S8-B1): the tax snapshot. No defaults: an order from before tax simply lacks the fields and reads as tax 0.
    taxAmount: { type: Number, min: 0 },
    taxMode: { type: String, enum: ['exclusive', 'inclusive'] },
    taxRatePercent: { type: Number, min: 0, max: 100 },
    taxLabel: { type: String, maxlength: 40 },
    discountCode: { type: String, default: null },
    discountAmount: { type: Number, min: 0, default: 0 },
    discountSnapshot: {
      type: new Schema(
        {
          discountId: { type: String, required: true },
          type: { type: String, required: true },
          value: { type: Number, required: true },
          minOrderAmount: { type: Number, default: null },
        },
        { _id: false },
      ),
      default: null,
    },
    // No default, like stockRestoredAt: the cancel filter requires it to be absent.
    discountRestoredAt: { type: Date },
    statusHistory: { type: [OrderStatusChangeSchema], default: [] },
    courier: { type: String, trim: true, maxlength: ORDER_COURIER_MAX, default: null },
    trackingNumber: { type: String, trim: true, maxlength: ORDER_TRACKING_NUMBER_MAX, default: null },
    trackingUrl: { type: String, trim: true, maxlength: ORDER_TRACKING_URL_MAX, default: null },
    paymentStatus: { type: String, required: true, enum: [...ORDER_PAYMENT_STATUSES], default: 'unpaid' },
    collectedAt: { type: Date, default: null },
    collectedAmount: { type: Number, min: 0, default: null },
    paidAt: { type: Date, default: null },
    stripeSessionId: { type: String, default: null },
    stripeSessionExpiresAt: { type: Date, default: null },
    notes: { type: [OrderNoteSchema], default: [] },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, trim: true, maxlength: ORDER_CANCEL_REASON_MAX, default: null },
    // No default: the cancel filter requires it to be absent ({ $exists: false }).
    stockRestoredAt: { type: Date },
  },
  { timestamps: true },
);

// A human-facing order id is unique inside a store (lookup and the dashboard both address orders by it).
OrderSchema.index({ store: 1, orderId: 1 }, { unique: true });

// The idempotency guarantee. Partial, so the orders that predate the key (and have none) never collide.
OrderSchema.index(
  { store: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);

// EP-02 seller order list. None of these is unique, so building them on an existing collection cannot fail on data.
// The "All" tab: one store, newest first.
OrderSchema.index({ store: 1, createdAt: -1 });
// Sprint 9 (EP-31.US03.T01): the list sorts by { createdAt, _id }; these two answer that sort from the index, so a store with thousands of orders pages fast.
OrderSchema.index({ store: 1, createdAt: -1, _id: -1 }, { name: 'store_createdAt_id' });
OrderSchema.index({ store: 1, status: 1, createdAt: -1, _id: -1 }, { name: 'store_status_createdAt_id' });
// A status tab: one store, one status, newest first. The per-status counts also read this index.
OrderSchema.index({ store: 1, status: 1, createdAt: -1 });
// Search inside one store. Phone is stored in E.164, so an exact or anchored-prefix match is an index range. A name
// search is a case-insensitive regex: it scans this index's keys for the one store only, never other stores' orders.
OrderSchema.index({ store: 1, phone: 1 });
OrderSchema.index({ store: 1, customerName: 1 });
// Sprint 5 EP-10 (D-108): the customer list, detail and statistics read one customer's orders by the normalized phone.
OrderSchema.index({ store: 1, phoneKey: 1 });
// Sprint 5 EP-11: the "waiting for confirmation" list and its dashboard count. Not unique, so building it cannot fail on data.
OrderSchema.index({ store: 1, confirmationStatus: 1, createdAt: -1 });
// Sprint 10 (EP-34.US02.T04): the cash sales of one POS shift (expected cash at close). PARTIAL: online orders have no shift and are not in it.
OrderSchema.index({ store: 1, posShift: 1 }, { name: 'store_posShift', partialFilterExpression: { posShift: { $exists: true } } });
// Sprint 10 (S10-B3): a receipt number is unique in a store (partial: online orders have none); the voids paid out of a shift's drawer.
OrderSchema.index({ store: 1, receiptNumber: 1 }, { unique: true, name: 'store_receiptNumber_unique', partialFilterExpression: { receiptNumber: { $type: 'string' } } });
OrderSchema.index({ store: 1, voidShift: 1 }, { name: 'store_voidShift', partialFilterExpression: { voidShift: { $exists: true } } });

export const Order: Model<IOrder> =
  (mongoose.models.Order as Model<IOrder> | undefined) ?? mongoose.model<IOrder>('Order', OrderSchema);
