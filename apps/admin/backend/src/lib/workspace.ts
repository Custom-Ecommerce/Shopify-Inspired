import * as authNs from '@markaz/auth';
import * as dbNs from '@markaz/db-schemas';
import * as syncNs from '@markaz/sync-core';
import { unwrapCjs } from '@/lib/cjs';

// The packages are CommonJS. Named imports of them fail under the ES module test runner, so the admin
// routes that the tests load read them through this module.
const auth = unwrapCjs(authNs);
const db = unwrapCjs(dbNs);
const sync = unwrapCjs(syncNs);

export const { adminCan, adminCapabilities, effectiveAdminLevel, ADMIN_LEVELS, ADMIN_CAPABILITIES, assertCan, PolicyDeniedError, writeAuditLog, hashPassword, verifyPassword, signSession, verifySession, isLocked, recordFailedAttempt, SESSION_MIN_SECRET_LENGTH } = auth;
export const { CommissionRateHistory } = db;
export const { StoreSyncRevision } = db;
export const { AuditLog, CommissionLedgerModel, PlatformSettingsModel, Store, Subscription, SubscriptionPayment, SubscriptionPlanModel, SyncOutbox, User } = db;
export const { enqueueSyncEvent, registerSyncOutboxModel } = sync;
export type { SyncOutboxModelPort } from '@markaz/sync-core';

// Sprint 4 EP-08: the account guard, limits and flows, and the models they use (EP-07 outbox for the account emails).
export const { AuthToken, NotificationOutbox, RateLimitCounter } = db;
// Sprint 8 (S8-B3): the members of a store (read only here: the sellers list shows how many each store has).
export const { StoreMember } = db;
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
  requestPasswordReset,
  resetPassword,
} = auth;

// Sprint 9 (EP-31.US01): the phone sign-in (shared rules in @markaz/auth), the admin second factor and the app version gate.
export const { MobileDevice, AdminSecondFactor, PLATFORM_SETTINGS_GLOBAL_TYPE } = db;
export const {
  MOBILE_ADMIN_AUDIENCE,
  startMobileSession,
  refreshMobileSession,
  endMobileSession,
  liveMobileDevice,
  activeMobileDevices,
  mongoMobileDeviceStore,
  memoryMobileDeviceStore,
  verifyMobileAccessToken,
  assertAppVersion,
  createMinVersionReader,
  UpgradeRequiredError,
  newTotpSecret,
  otpauthUri,
  matchTotpStep,
  sealSecret,
  openSecret,
  newRecoveryCodes,
  hashRecoveryCode,
} = auth;

// Sprint 15 phase 3: the marketing site's content (sections and their published versions), edited in the admin console.
export const { SiteContent, SiteContentVersion } = db;
