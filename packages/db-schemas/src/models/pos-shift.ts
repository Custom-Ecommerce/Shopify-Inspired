import mongoose, { Schema, type Model, type Types } from 'mongoose';

export const POS_SHIFT_MODEL_STATUSES = ['open', 'closed'] as const;
export type PosShiftModelStatus = (typeof POS_SHIFT_MODEL_STATUSES)[number];

/**
 * Collection: posshifts (Sprint 10, EP-34.US02.T04, D-124). One cash shift of one cashier at one register. Opened with startingCash; closed with countedCash,
 * when cashSales (the cash POS orders of the shift), expectedCash (startingCash + cashSales) and difference (countedCash - expectedCash, negative = short)
 * are stored. Money is whole rupees. A manager may force close another cashier's shift with a reason. revision is the compare-and-set counter.
 *
 * Indexes (declared here, planned by scripts/ensure-indexes.mjs):
 *   {store, cashier}    unique PARTIAL (status open): one open shift per cashier in a store
 *   {store, register}   unique PARTIAL (status open): one open shift per register
 *   {store, openedAt}   the shift list, newest first
 */
export interface IPosShift {
  _id: Types.ObjectId;
  store: Types.ObjectId;
  cashier: Types.ObjectId;
  register: string;
  status: PosShiftModelStatus;
  startingCash: number;
  openedAt: Date;
  countedCash: number | null;
  cashSales: number | null;
  /** S10-B3: cash paid out of the drawer during the shift (cash refunds, voids of earlier shifts' sales). Null on a shift closed before B3. */
  cashOut: number | null;
  expectedCash: number | null;
  difference: number | null;
  closedAt: Date | null;
  closedBy: Types.ObjectId | null;
  forceClosed: boolean;
  closeReason: string | null;
  revision: number;
  createdAt: Date;
  updatedAt: Date;
}

const wholeRupees = { validator: (value: unknown) => value === null || value === undefined || Number.isInteger(value), message: 'must be whole rupees' };

const PosShiftSchema = new Schema<IPosShift>(
  {
    store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    cashier: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    register: { type: String, required: true, trim: true, maxlength: 40 },
    status: { type: String, enum: [...POS_SHIFT_MODEL_STATUSES], default: 'open', required: true },
    startingCash: { type: Number, required: true, min: 0, validate: wholeRupees },
    openedAt: { type: Date, required: true },
    countedCash: { type: Number, default: null, min: 0, validate: wholeRupees },
    cashSales: { type: Number, default: null, min: 0, validate: wholeRupees },
    cashOut: { type: Number, default: null, min: 0, validate: wholeRupees },
    // No minimum (S10-B3): cash paid out for an earlier day's sale can take the expected cash below zero.
    expectedCash: { type: Number, default: null, validate: wholeRupees },
    difference: { type: Number, default: null, validate: wholeRupees },
    closedAt: { type: Date, default: null },
    closedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    forceClosed: { type: Boolean, default: false },
    closeReason: { type: String, default: null, maxlength: 300 },
    revision: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: 'posshifts', bufferCommands: false },
);

PosShiftSchema.index({ store: 1, cashier: 1 }, { unique: true, partialFilterExpression: { status: 'open' }, name: 'store_cashier_open_unique' });
PosShiftSchema.index({ store: 1, register: 1 }, { unique: true, partialFilterExpression: { status: 'open' }, name: 'store_register_open_unique' });
PosShiftSchema.index({ store: 1, openedAt: -1 }, { name: 'store_openedAt' });

export const PosShift: Model<IPosShift> = (mongoose.models.PosShift as Model<IPosShift> | undefined) ?? mongoose.model<IPosShift>('PosShift', PosShiftSchema);
