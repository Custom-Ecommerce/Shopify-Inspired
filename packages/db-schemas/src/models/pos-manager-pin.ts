import mongoose, { Schema, type Model, type Types } from 'mongoose';

/**
 * Collection: posmanagerpins (Sprint 10, EP-34.US02.T02, D-124). The manager PIN of one owner or manager in one store. The PIN itself is NEVER stored:
 * pinHash is a salted scrypt hash ("scrypt1$salt$hash", select:false). failedAttempts and lockedUntil lock the PIN after 5 wrong tries (15 minutes),
 * like the login limiter. revision is the compare-and-set counter.
 *
 * Indexes (declared here, planned by scripts/ensure-indexes.mjs):
 *   {store, user}   unique: one PIN per person per store
 */
export interface IPosManagerPin {
  _id: Types.ObjectId;
  store: Types.ObjectId;
  user: Types.ObjectId;
  pinHash: string;
  failedAttempts: number;
  lockedUntil: Date | null;
  revision: number;
  createdAt: Date;
  updatedAt: Date;
}

const PosManagerPinSchema = new Schema<IPosManagerPin>(
  {
    store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pinHash: { type: String, required: true, select: false, match: /^scrypt1\$[0-9a-f]{32}\$[0-9a-f]{64}$/ },
    failedAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    revision: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: 'posmanagerpins', bufferCommands: false },
);

PosManagerPinSchema.index({ store: 1, user: 1 }, { unique: true, name: 'store_user_unique' });

export const PosManagerPin: Model<IPosManagerPin> =
  (mongoose.models.PosManagerPin as Model<IPosManagerPin> | undefined) ?? mongoose.model<IPosManagerPin>('PosManagerPin', PosManagerPinSchema);
