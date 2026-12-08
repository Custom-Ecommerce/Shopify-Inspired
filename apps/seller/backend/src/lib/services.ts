import { unwrapCjs } from '@/lib/cjs';
import * as authNs from '@markaz/auth';
import * as dbNs from '@markaz/db-schemas';

// The packages are CommonJS. Read their exports through the default object when it is present, the
// same way the receiver, digest, and contracts modules do, so the Next bundler and the ES module
// test runner agree.
const auth: typeof authNs = unwrapCjs(authNs);
const db: typeof dbNs = unwrapCjs(dbNs);

export const {
  hashPassword,
  verifyPassword,
  signSession,
  isLocked,
  recordFailedAttempt,
  SESSION_MIN_SECRET_LENGTH,
  SESSION_COOKIE_NAME,
  verifySession,
  PolicyConfigError,
  PolicyDeniedError,
  writeAuditLog,
} = auth;

export const User = db.User;
export const AuditLog = db.AuditLog;
export const RateLimitCounter = db.RateLimitCounter;

/**
 * Loaded on first use. @markaz/billing creates its Stripe client at import time, which needs
 * STRIPE_SECRET_KEY, so importing it eagerly would break every route that merely shares this module.
 */
export async function loadBillingPorts(): Promise<ReturnType<typeof import('@markaz/billing').getBillingPorts>> {
  const mod = await import('@markaz/billing');
  const resolved = unwrapCjs(mod);
  resolved.registerBillingPorts(db.billingPortsImpl);
  return resolved.getBillingPorts();
}

// B10.0 shims: policy, the list envelope, and the commerce models, read through the same default-object pattern.
import * as compatNs from '@markaz/api-compat';
const compat: typeof compatNs = unwrapCjs(compatNs);
export const listEnvelope = compat.listEnvelope;
export const assertCan = auth.assertCan;
// EP-02: which policy row guards each order action (D-067).
export const ORDER_ACTIONS = auth.ORDER_ACTIONS;
export const PUBLIC_CATEGORY_READABLE_FIELDS = auth.PUBLIC_CATEGORY_READABLE_FIELDS;
export const SELLER_STORE_READABLE_FIELDS = auth.SELLER_STORE_READABLE_FIELDS;
export const Discount = db.Discount;
export const Review = db.Review;

// B10.2 shims: the return and referral models.
export const Return = db.Return;
export const Referral = db.Referral;

// B10.3 shims: the category and media models.
export const Category = db.Category;
export const Media = db.Media;

// B10.4 shims: the store article and order models.
export const StoreArticle = db.StoreArticle;
export const StorePage = db.StorePage;
export const ContactMessage = db.ContactMessage;
export const SupportTicket = db.SupportTicket;
export const Order = db.Order;
// Track B shims: the storefront API reads stores and the catalog.
export const Store = db.Store;
export const Product = db.Product;
export const productSkus = db.productSkus;
export const StockMovement = db.StockMovement;
export const ArchivedReview = db.ArchivedReview;
// Sprint 4 EP-07: the notification outbox and the seller's in-app alerts.
export const NotificationOutbox = db.NotificationOutbox;
// Sprint 6 (S6-B7): the retention purge reads the sent sync events.
export const SyncOutbox = db.SyncOutbox;
export const SellerAlert = db.SellerAlert;
// Sprint 9 (EP-31.US03): the answers of phone writes, kept 7 days.
export const IdempotencyRecord = db.IdempotencyRecord;
// Sprint 9 (EP-31.US01): one row per signed-in phone.
export const MobileDevice = db.MobileDevice;
export const {
  MOBILE_ACCESS_TTL_SECONDS,
  MOBILE_SELLER_AUDIENCE,
  signMobileAccessToken,
  verifyMobileAccessToken,
  startMobileSession,
  refreshMobileSession,
  endMobileSession,
  liveMobileDevice,
  activeMobileDevices,
  mongoMobileDeviceStore,
  memoryMobileDeviceStore,
  assertAppVersion,
  createMinVersionReader,
  UpgradeRequiredError,
} = auth;
// Sprint 8 (S8-B2, D-118): the team of a store (staff roles and invites).
export const StoreMember = db.StoreMember;
// Sprint 8 (S8-B4, D-118): the API keys of a store.
export const ApiKey = db.ApiKey;
// Sprint 10 (EP-34.US02, D-124): the manager PIN (hash only) and the cash shifts of the POS.
export const PosManagerPin = db.PosManagerPin;
export const PosShift = db.PosShift;
export const PosReceiptCounter = db.PosReceiptCounter;
// Sprint 4 EP-05 (D-088): the new commission ledger. The old commissionLedger is never used from the seller backend.
export const CommissionEntry = db.CommissionEntry;
// Sprint 4 EP-05.US03 (D-090): payouts to stores, settled against the ledger above.
export const Payout = db.Payout;

// Sprint 4 EP-08: account links, the per-request session guard, the account-route limits and the account flows.
export const AuthToken = db.AuthToken;
// Sprint 4 EP-04.US06 (D-095): go-live reads storeApprovalRequired from the platform settings.
export const PlatformSettingsModel = db.PlatformSettingsModel;
// Sprint 6 EP-14 (D-118): GET /api/plans reads the active subscription plans.
export const SubscriptionPlanModel = db.SubscriptionPlanModel;
// Sprint 6 EP-14 (D-118): a seller's subscription decides the plan limits that are enforced.
export const Subscription = db.Subscription;
// Sprint 8 (S8-B6): free months earned by referrals.
export const SubscriptionCredit = db.SubscriptionCredit;
// Sprint 8 (S8-B6): the anonymous storefront counters.
export const DailyStat = db.DailyStat;
export const ProductDailyStat = db.ProductDailyStat;
// Sprint 6 (S6-B4): manual subscription payments (requested, claimed, confirmed, rejected, void).
export const SubscriptionPayment = db.SubscriptionPayment;
export const PLATFORM_SETTINGS_GLOBAL_TYPE = db.PLATFORM_SETTINGS_GLOBAL_TYPE;
export const {
  createSessionGuard,
  toSessionUserRecord,
  sessionTokenVersion,
  SESSION_USER_FIELDS,
  SessionRejectedError,
  RateLimitedError,
  createAuthRateLimiter,
  mongoRateCounterStore,
  memoryRateCounterStore,
  LOGIN_ACCOUNT_RULE,
  LOGIN_IP_RULE,
  FORGOT_IP_RULE,
  FORGOT_EMAIL_RULE,
  RESET_IP_RULE,
  RESEND_VERIFY_RULE,
  requestPasswordReset,
  resetPassword,
  sendPasswordChanged,
  sendEmailVerification,
  requestEmailChange,
  confirmEmailToken,
  // Sprint 8 (S8-B2, D-118): invite tokens (the hash is stored, the raw value is in the link) and the seller capability matrix.
  generateRawToken,
  hashAuthToken,
  isRawTokenShape,
  sellerCan,
  SELLER_ROLES,
  SELLER_CAPABILITIES,
  OWNER_ONLY_CAPABILITIES,
  sellerCapabilities,
  isStaffRole,
  isSellerRole,
  settingsGroupCapabilities,
  // Sprint 10 (EP-34.US02.T02, D-124): the manager PIN (salted hash, constant-time compare, lockout).
  hashManagerPin,
  verifyManagerPin,
  isPinApproverRole,
  isPinAction,
  isPinLocked,
  recordPinFailure,
  recordPinSuccess,
} = auth;

// Sprint 4 EP-07.US04 (D-092): broadcasts and unsubscribes (seller database).
export const Broadcast = db.Broadcast;
export const EmailUnsubscribe = db.EmailUnsubscribe;

// Sprint 5 EP-10.US01 (D-107): the seller's private note and tags on a customer. There is no customer collection.
export const CustomerNote = db.CustomerNote;

// Sprint 5 EP-11.US02 (D-107): the phones and emails a store refuses orders from.
export const BlockedContact = db.BlockedContact;

// Sprint 5 EP-28 (D-107): carts a shopper left behind after typing a phone and seeing the consent line (7 day TTL).
export const AbandonedCart = db.AbandonedCart;

// Sprint 15 phase 3: the marketing site's content (sections and their published versions).
export const SiteContent = db.SiteContent;
export const SiteContentVersion = db.SiteContentVersion;
