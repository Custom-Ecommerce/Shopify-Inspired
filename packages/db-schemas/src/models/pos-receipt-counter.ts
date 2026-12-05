import mongoose, { Schema, type Model, type Types } from 'mongoose';

/**
 * Collection: posreceiptcounters (Sprint 10, EP-34.US03.T02, D-124). The receipt number series of one register of one store: ONE row per
 * {store, registerCode}, whose seq is taken with an atomic $inc (findOneAndUpdate, upsert), so two parallel sales never get the same number.
 * The receipt number is POS-<registerCode>-<seq, 6 digits>; Order {store, receiptNumber} is unique as a second guard.
 *
 * Indexes (declared here, planned by scripts/ensure-indexes.mjs):
 *   {store, registerCode}   unique: one series per register
 */
export interface IPosReceiptCounter {
  _id: Types.ObjectId;
  store: Types.ObjectId;
  registerCode: string;
  seq: number;
  createdAt: Date;
  updatedAt: Date;
}

const PosReceiptCounterSchema = new Schema<IPosReceiptCounter>(
  {
    store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    registerCode: { type: String, required: true, match: /^[A-Z0-9]{1,8}$/ },
    seq: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, collection: 'posreceiptcounters', bufferCommands: false },
);

PosReceiptCounterSchema.index({ store: 1, registerCode: 1 }, { unique: true, name: 'store_registerCode_unique' });

export const PosReceiptCounter: Model<IPosReceiptCounter> =
  (mongoose.models.PosReceiptCounter as Model<IPosReceiptCounter> | undefined) ?? mongoose.model<IPosReceiptCounter>('PosReceiptCounter', PosReceiptCounterSchema);
