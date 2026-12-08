
import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

export const PLATFORM_SETTINGS_GLOBAL_TYPE = 'platformSettings' as const;

/**
 * Mirrors the Payload platformSettings GLOBAL (apps/admin/src/globals/PlatformSettings.ts).
 *
 * Payload 3 stores every global in ONE collection named globals, discriminated by globalType
 * (verified against the reference database adapter, version 3.88.0).
 * This model is therefore a view on that shared collection. It is not a key/value table.
 * Read-only from this package: staff change defaults in the admin UI, and this code reads them.
 */
/**
 * S11-B9c (D-132): the one announcement bar on seller storefronts. Optional: a document from before it has none, which reads as switched off. The rules
 * and the limits live in @markaz/contracts (platform-banner.ts); the admin backend checks them before every write.
 */
const storefrontBannerSchema = new Schema(
  {
    enabled: { type: Boolean },
    textEn: { type: String, maxlength: 90 },
    textUr: { type: String, maxlength: 90 },
    linkUrl: { type: String, maxlength: 300 },
    buttonEn: { type: String, maxlength: 30 },
    buttonUr: { type: String, maxlength: 30 },
    style: { type: String, enum: ['info', 'promo'] },
    scroll: { type: Boolean },
    startsAt: { type: String },
    endsAt: { type: String },
    audience: { type: new Schema({ mode: { type: String, enum: ['all', 'plans'] }, planKeys: { type: [String] } }, { _id: false }) },
    dismissible: { type: Boolean },
    /** One more when what a shopper sees changes: the key of a shopper's "closed". */
    version: { type: Number, min: 0 },
    /** One more on every save: the compare-and-set of the console. */
    revision: { type: Number, min: 0 },
    /** The admin account that saved it last. Never sent to a storefront. */
    updatedBy: { type: String },
    updatedAt: { type: String },
  },
  { _id: false },
);

/**
 * Sprint 15a: the platform look. `theme` is one of the ids in @markaz/design-tokens (the admin backend checks the whitelist before every write; the
 * seller backend falls back to the default for anything else). Missing means the default, amber-minimal.
 */
const platformLookSchema = new Schema(
  {
    theme: { type: String, maxlength: 32 },
    /** The admin account that saved it last, and when. Never sent to a browser. */
    updatedBy: { type: String },
    updatedAt: { type: String },
  },
  { _id: false },
);

/**
 * Sprint 15 phase 5: the platform's default font pairing, one of the ids in @markaz/design-tokens (checked by the admin backend before every write; anything
 * else reads as the default, classic). Its own field, not inside `platform`: a theme save replaces that whole object.
 */
const platformFontSchema = new Schema(
  {
    font: { type: String, maxlength: 32 },
    /** The admin account that saved it last, and when. Never sent to a browser. */
    updatedBy: { type: String },
    updatedAt: { type: String },
  },
  { _id: false },
);

const platformSettingsSchema = new Schema(
  {
    globalType: { type: String, required: true },
    defaultCommissionRate: { type: Number, required: true, min: 0, max: 100, default: 4 },
    maxStoresPerSeller: { type: Number, min: 1, default: 3 },
    settingsRevision: { type: Number, default: 0 },
    stripeCommissionNote: { type: String },
    /** Sprint 4 D-094/D-095: when true, a seller's go-live waits for an admin to activate the store. Missing means false. */
    storeApprovalRequired: { type: Boolean, default: false },
    /**
     * Sprint 6 D-116: the commission percent on cash-on-delivery orders. Same type and bounds as defaultCommissionRate, but the
     * default is 0: COD orders carry no commission unless an operator sets one. A store's custom rate never applies to COD.
     */
    codCommissionPercent: { type: Number, min: 0, max: 100, default: 0 },
    /** Sprint 6 D-118: how a seller pays a subscription by hand (bank, JazzCash, Easypaisa). Plain text; escaped on output. */
    paymentInstructions: { type: String, maxlength: 1000 },
    /** Days a lapsed subscription keeps its plan limits before falling back to Free (0 to 30). */
    graceDays: { type: Number, min: 0, max: 30, default: 7 },
    /** Days of a free trial on signing up for a paid plan (0 to 60). */
    trialDays: { type: Number, min: 0, max: 60, default: 0 },
    /** Where a seller can reach the platform (shown next to the payment instructions). */
    supportEmail: { type: String, maxlength: 254 },
    supportPhone: { type: String, maxlength: 30 },
    /** Sprint 8 (S8-B5, D-118): free months a referrer earns per rewarded referral; 0 turns referrals off. */
    referralRewardMonths: { type: Number, min: 0, max: 12, default: 1 },
    /** The most referrals one referrer can be rewarded for in a month. */
    referralMonthlyCap: { type: Number, min: 0, max: 100, default: 5 },
    /** Sprint 9 (EP-31.US01.T08): the oldest version of each phone app that is still served. Missing means every version. */
    minSellerAppVersion: { type: String, maxlength: 32 },
    minAdminAppVersion: { type: String, maxlength: 32 },
    storefrontBanner: { type: storefrontBannerSchema, default: undefined },
    platform: { type: platformLookSchema, default: undefined },
    platformFont: { type: platformFontSchema, default: undefined },
  },
  { timestamps: true, collection: 'globals' },
);

export type PlatformSettingsDoc = InferSchemaType<typeof platformSettingsSchema>;

export const PlatformSettingsModel: Model<PlatformSettingsDoc> =
  (models.PlatformSettings as Model<PlatformSettingsDoc> | undefined) ??
  model<PlatformSettingsDoc>('PlatformSettings', platformSettingsSchema);
