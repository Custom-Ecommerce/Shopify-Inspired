import { isFontId, isThemeId, type FontId, type ThemeId } from "@markaz/design-tokens";
import { adminTrafficSchema, type AdminTraffic } from "@markaz/contracts/admin-traffic";
import { adminReferralListSchema, type AdminReferralList } from "@markaz/contracts/admin-referrals";
import { referralStateToQuery, type ReferralListState } from "@/lib/referrals";
import type { ModerationReview, ModerationReviewList } from "@markaz/contracts";
import { reviewStateToQuery, type ReviewAction, type ReviewListState } from "@/lib/reviews";
import { paymentApiQuery, type PaymentAction, type PaymentListState } from "@/lib/subscription-payments";
import { orderStateToQuery, type OrderListState } from "@/lib/orders";
import {
  adminStoreDetailSchema,
  adminStoreListEnvelopeSchema,
  storeStatusChangeResponseSchema,
  type AdminStoreDetail,
  type AdminStoreListEnvelope,
  type StoreStatusChangeRequest,
  type StoreStatusChangeResponse,
  adminSellerListEnvelopeSchema,
  adminSellerStatusResponseSchema,
  adminSellerStoreLimitSchema,
  adminSellerStoreLimitSetResponseSchema,
  type AdminSellerStatusResponse,
  type AdminSellerStoreLimit,
  type AdminSellerStoreLimitSetResponse,
  adminSyncOutboxSchema,
  adminAuditListSchema,
  type AdminSellerListEnvelope,
  type AdminSyncOutbox,
  type AdminAuditList,
  adminLedgerListSchema,
  adminCommissionRatesSchema,
  adminSubscriptionPlanListSchema,
  adminPaymentListSchema,
  adminUserListSchema,
  retryResponseSchema,
  failedEmailListSchema,
  retentionRunResponseSchema,
  type FailedEmailRow,
  type RetentionRunResponse,
  adminUserResponseSchema,
  type AdminUser,
  adminOrderListSchema,
  adminOrderDetailResponseSchema,
  type AdminOrderList,
  type AdminOrderDetail,
  adminPaymentWriteResponseSchema,
  type AdminPaymentList,
  type AdminPaymentWriteResponse,
  type AdminLedgerList,
  type AdminCommissionRates,
  type AdminSubscriptionPlanList,
} from "@/lib/contracts";
import { adminPlatformBannerResponseSchema } from "@/lib/contracts";
import {
  previewLinkParser,
  sectionListParser,
  sectionViewParser,
  uploadedImageParser,
  type Content,
  type PreviewLink,
  type SiteSectionList,
  type SiteWriteResult,
  type UploadedImage,
} from "@/lib/site-content";
import type { SiteSectionKey } from "@markaz/contracts";
import type { AdminPlatformBannerResponse, PlatformBannerUpdateRequest } from "@markaz/contracts";
import { auditStateToQuery, type AuditListState } from "@/lib/audit";
import { sellerStateToQuery, type SellerListState } from "@/lib/sellers";
import { syncStateToQuery, type SyncListState } from "@/lib/sync";
import { listStateToQuery, type StoreListState } from "@/lib/stores";
import { ledgerStateToQuery, ratesStateToQuery, type CommissionListState } from "@/lib/commission";
import { subscriptionStateToQuery, type SubscriptionListState } from "@/lib/subscriptions";
import { adminOverviewSchema, adminPlanWriteResponseSchema, adminSellerPlansResponseSchema, type AdminOverview, type AdminPlanWriteResponse, type AdminSellerPlansResponse } from "@/lib/contracts";
import {
  commissionReportSchema,
  payoutBalanceListSchema,
  payoutFullDetailsSchema,
  payoutListSchema,
  payoutRowSchema,
  type CommissionReport,
  type PayoutBalanceList,
  type PayoutFullDetails,
  type PayoutList,
  type PayoutRow,
} from "@/lib/contracts";
import { reportQuery, type ReportPeriodValue } from "@/lib/payouts";
import { historyParser, loose, type RateHistoryList } from "@/lib/commission-rates";
import {
  moderationPermanentDeleteResponseSchema,
  moderationProductListSchema,
  moderationProductSchema,
  type ModerationPermanentDeleteResponse,
  type ModerationProduct,
  type ModerationProductList,
} from "@/lib/contracts";
import { productStateToQuery, type ModerationAction, type ProductListState } from "@/lib/products";
import {
  adminPlatformSettingsSchema,
  adminSettingsUpdateResponseSchema,
  type AdminPlatformSettings,
  type AdminSettingsUpdateRequest,
  type AdminSettingsUpdateResponse,
} from "@/lib/contracts";

/** A failed call, with the HTTP status the console's proxy answered and the backend's message. */
export class ApiError extends Error {
  readonly status: number;
  readonly issues: Array<{ path: string; message: string }>;

  constructor(status: number, message: string, issues: Array<{ path: string; message: string }> = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.issues = issues;
  }
}

interface Parser<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false };
}

const FALLBACK: Record<number, string> = {
  401: "Your session has expired. Sign in again.",
  403: "You do not have permission to do that.",
  404: "Not found.",
  409: "The store was changed by someone else. Reload and try again.",
  422: "Check the details and try again.",
  503: "The admin service is unavailable. Try again shortly.",
};

async function call<T>(url: string, parser: Parser<T>, init: RequestInit = {}, pick: (payload: unknown) => unknown = (p) => p): Promise<T> {
  let response: Response;
  try {
    const headers: Record<string, string> = { accept: "application/json" };
    if (init.body !== undefined) headers["content-type"] = "application/json";
    response = await fetch(url, { ...init, headers, cache: "no-store" });
  } catch (err) {
    if (init.signal?.aborted) throw err;
    throw new ApiError(0, "Could not reach the console. Check your connection.");
  }
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const message = typeof payload?.error === "string" ? payload.error : (FALLBACK[response.status] ?? "Something went wrong. Try again.");
    const issues = Array.isArray(payload?.issues) ? (payload.issues as Array<{ path: string; message: string }>) : [];
    throw new ApiError(response.status, message, issues);
  }
  const parsed = parser.safeParse(pick(payload));
  if (!parsed.success) throw new ApiError(502, "The admin service answered with an unexpected shape.");
  return parsed.data;
}

export function listStores(state: StoreListState, signal?: AbortSignal): Promise<AdminStoreListEnvelope> {
  return call("/api/stores?" + listStateToQuery(state, true), adminStoreListEnvelopeSchema as Parser<AdminStoreListEnvelope>, { signal });
}

export function getStore(id: string, signal?: AbortSignal): Promise<AdminStoreDetail> {
  return call("/api/stores/" + encodeURIComponent(id), adminStoreDetailSchema as Parser<AdminStoreDetail>, { signal }, (p) => (p as { store?: unknown } | null)?.store);
}

export function changeStoreStatus(id: string, input: StoreStatusChangeRequest): Promise<StoreStatusChangeResponse> {
  return call("/api/stores/" + encodeURIComponent(id) + "/status", storeStatusChangeResponseSchema as Parser<StoreStatusChangeResponse>, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function listModerationProducts(state: ProductListState, signal?: AbortSignal): Promise<ModerationProductList> {
  return call("/api/products?" + productStateToQuery(state, true), moderationProductListSchema as Parser<ModerationProductList>, { signal });
}

/** One moderation action. A restore carries no reason. */
export function runModerationAction(action: ModerationAction, productId: string, reason: string): Promise<ModerationProduct | ModerationPermanentDeleteResponse> {
  const init = { method: "POST", body: JSON.stringify(action === "restore" ? { productId } : { productId, reason }) };
  const url = "/api/products/" + action;
  if (action === "permanent-delete") return call(url, moderationPermanentDeleteResponseSchema as Parser<ModerationPermanentDeleteResponse>, init);
  return call(url, moderationProductSchema as Parser<ModerationProduct>, init);
}

export function listSellers(state: SellerListState, signal?: AbortSignal): Promise<AdminSellerListEnvelope> {
  return call("/api/sellers?" + sellerStateToQuery(state, true), adminSellerListEnvelopeSchema as Parser<AdminSellerListEnvelope>, { signal });
}

/** Sprint 4 EP-08.US03: suspend (with a reason) or unsuspend a seller account. */
export function changeSellerStatus(id: string, input: { status: "suspended" | "active"; reason?: string }): Promise<AdminSellerStatusResponse> {
  return call("/api/sellers/" + encodeURIComponent(id) + "/status", adminSellerStatusResponseSchema as Parser<AdminSellerStatusResponse>, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Sprint 6 EP-12.US02.T03: a seller's store limit: the override, the effective limit and where it comes from. */
export function getSellerStoreLimit(id: string, signal?: AbortSignal): Promise<AdminSellerStoreLimit> {
  return call("/api/sellers/" + encodeURIComponent(id) + "/store-limit", adminSellerStoreLimitSchema as Parser<AdminSellerStoreLimit>, { signal });
}

/** Sprint 6 EP-12.US02.T02: set (a whole number from 1) or clear (null) a seller's store-limit override, with a reason. */
export function setSellerStoreLimit(id: string, input: { storeLimitOverride: number | null; reason: string }): Promise<AdminSellerStoreLimitSetResponse> {
  return call("/api/sellers/" + encodeURIComponent(id) + "/store-limit", adminSellerStoreLimitSetResponseSchema as Parser<AdminSellerStoreLimitSetResponse>, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getSyncOutbox(state: SyncListState, signal?: AbortSignal): Promise<AdminSyncOutbox> {
  return call("/api/sync/outbox?" + syncStateToQuery(state, true), adminSyncOutboxSchema as Parser<AdminSyncOutbox>, { signal });
}

export function listAudit(state: AuditListState, signal?: AbortSignal): Promise<AdminAuditList> {
  return call("/api/audit?" + auditStateToQuery(state, true), adminAuditListSchema as Parser<AdminAuditList>, { signal });
}

export function listCommissionLedger(state: CommissionListState, signal?: AbortSignal): Promise<AdminLedgerList> {
  return call("/api/commission/ledger?" + ledgerStateToQuery(state, true), adminLedgerListSchema as Parser<AdminLedgerList>, { signal });
}

export function listCommissionRates(state: CommissionListState, signal?: AbortSignal): Promise<AdminCommissionRates> {
  return call("/api/commission/rates?" + ratesStateToQuery(state, true), adminCommissionRatesSchema as Parser<AdminCommissionRates>, { signal });
}

/** Sprint 4 EP-05.US02: sets (rate) or clears (rate null) a store's custom commission rate. A reason is required. */
export function changeStoreRate(id: string, input: { rate: number | null; reason: string }): Promise<Record<string, unknown>> {
  const url = "/api/commission/stores/" + encodeURIComponent(id);
  const init = input.rate === null ? { method: "DELETE", body: JSON.stringify({ reason: input.reason }) } : { method: "PUT", body: JSON.stringify(input) };
  return call(url, loose, init);
}

/** Changes the platform default commission rate. A reason is required. */
export function changeDefaultRate(input: { rate: number; reason: string }): Promise<Record<string, unknown>> {
  return call("/api/commission/default", loose, { method: "PUT", body: JSON.stringify(input) });
}

export function listRateHistory(page: number, signal?: AbortSignal): Promise<RateHistoryList> {
  return call("/api/commission/history?page=" + page, historyParser, { signal });
}

export function listSubscriptionPlans(state: SubscriptionListState, signal?: AbortSignal): Promise<AdminSubscriptionPlanList> {
  return call("/api/subscription-plans?" + subscriptionStateToQuery(state, true), adminSubscriptionPlanListSchema as Parser<AdminSubscriptionPlanList>, { signal });
}

/** Sprint 6 EP-14.US02.T08: the plan, status and usage of the sellers on the page (a failure only hides the plan column). */
export function getSellerPlans(ids: readonly string[], signal?: AbortSignal): Promise<AdminSellerPlansResponse> {
  return call("/api/sellers/plans?ids=" + ids.map(encodeURIComponent).join(","), adminSellerPlansResponseSchema as Parser<AdminSellerPlansResponse>, { signal });
}

/** Sprint 6 EP-14.US01: create a plan. The answer is the new plan (revision 0). */
export function createPlan(input: unknown): Promise<AdminPlanWriteResponse> {
  return call("/api/subscription-plans", adminPlanWriteResponseSchema as Parser<AdminPlanWriteResponse>, { method: "POST", body: JSON.stringify(input) });
}

/** Sprint 6 EP-14.US01: change a plan. The body carries the revision the admin saw and a reason. */
export function updatePlan(id: string, input: unknown): Promise<AdminPlanWriteResponse> {
  return call("/api/subscription-plans/" + encodeURIComponent(id), adminPlanWriteResponseSchema as Parser<AdminPlanWriteResponse>, { method: "PATCH", body: JSON.stringify(input) });
}

/** Sprint 6 EP-14.US01: archive a plan (the only removal). The body carries the revision and a reason. */
export function archivePlan(id: string, input: { revision: number; reason: string }): Promise<AdminPlanWriteResponse> {
  return call("/api/subscription-plans/" + encodeURIComponent(id) + "/archive", adminPlanWriteResponseSchema as Parser<AdminPlanWriteResponse>, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** The platform settings. The answer is one document, so there is no list envelope and no id. */
export function getSettings(signal?: AbortSignal): Promise<AdminPlatformSettings> {
  return call("/api/settings", adminPlatformSettingsSchema as Parser<AdminPlatformSettings>, { signal }, (p) => (p as { settings?: unknown } | null)?.settings);
}

/** Changes the settings sent. The answer carries the new settings and the sync event queued for sellers, or null. */
export function updateSettings(input: AdminSettingsUpdateRequest): Promise<AdminSettingsUpdateResponse> {
  return call("/api/settings", adminSettingsUpdateResponseSchema as Parser<AdminSettingsUpdateResponse>, { method: "PATCH", body: JSON.stringify(input) });
}

/** S11-B9c (D-132): the platform's announcement bar on seller storefronts. */
export function getPlatformBanner(signal?: AbortSignal): Promise<AdminPlatformBannerResponse> {
  return call("/api/storefront-banner", adminPlatformBannerResponseSchema as Parser<AdminPlatformBannerResponse>, { signal });
}

/** Saves the whole banner with the version it was loaded at (a clash is 409) and a reason. */
export function updatePlatformBanner(input: PlatformBannerUpdateRequest): Promise<AdminPlatformBannerResponse> {
  return call("/api/storefront-banner", adminPlatformBannerResponseSchema as Parser<AdminPlatformBannerResponse>, { method: "PUT", body: JSON.stringify(input) });
}

// ------------------------------------------------------------------------------------------------------------------------------ Sprint 15 phase 3: Site content

const siteUrl = (key: SiteSectionKey, suffix = ""): string => "/api/site-content/" + encodeURIComponent(key) + suffix;

export function listSiteSections(signal?: AbortSignal): Promise<SiteSectionList> {
  return call("/api/site-content", sectionListParser, { signal });
}

export function getSiteSection(key: SiteSectionKey, signal?: AbortSignal): Promise<SiteWriteResult> {
  return call(siteUrl(key), sectionViewParser, { signal });
}

/** Saves the draft. `revision` is the one the editor loaded: when someone else saved since, the answer is a 409. */
export function saveSiteDraft(input: { key: SiteSectionKey; revision: number; content: Content }): Promise<SiteWriteResult> {
  return call(siteUrl(input.key), sectionViewParser, { method: "PUT", body: JSON.stringify({ revision: input.revision, content: input.content }) });
}

/** Puts the saved draft live. A banned claim or a missing field is a 422 whose issues name the fields. */
export function publishSiteSection(input: { key: SiteSectionKey; revision: number }): Promise<SiteWriteResult> {
  return call(siteUrl(input.key, "/publish"), sectionViewParser, { method: "POST", body: JSON.stringify({ revision: input.revision }) });
}

/** Hides the section on the site again. The draft and the history stay. */
export function unpublishSiteSection(input: { key: SiteSectionKey; revision: number }): Promise<SiteWriteResult> {
  return call(siteUrl(input.key, "/unpublish"), sectionViewParser, { method: "POST", body: JSON.stringify({ revision: input.revision }) });
}

/** Copies an old published version into the draft. It goes live only when it is published again. */
export function restoreSiteVersion(input: { key: SiteSectionKey; revision: number; version: number }): Promise<SiteWriteResult> {
  return call(siteUrl(input.key, "/restore"), sectionViewParser, { method: "POST", body: JSON.stringify({ revision: input.revision, version: input.version }) });
}

/** A link to the real marketing page with the saved draft, good for 15 minutes. */
export function createSitePreview(key: SiteSectionKey): Promise<PreviewLink> {
  return call(siteUrl(key, "/preview"), previewLinkParser, { method: "POST", body: "{}" });
}

/** One picture to the image store. A multipart form, so the browser sets the content type. */
export async function uploadSiteImage(file: File): Promise<UploadedImage> {
  const form = new FormData();
  form.append("file", file);
  let response: Response;
  try {
    response = await fetch("/api/site-content/media", { method: "POST", body: form, cache: "no-store" });
  } catch {
    throw new ApiError(0, "Could not reach the console. Check your connection.");
  }
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) throw new ApiError(response.status, typeof payload?.error === "string" ? payload.error : (FALLBACK[response.status] ?? "The picture could not be uploaded."));
  const parsed = uploadedImageParser.safeParse(payload);
  if (!parsed.success) throw new ApiError(502, "The admin service answered with an unexpected shape.");
  return parsed.data;
}

/** Sprint 15a: the platform's default theme (Settings, Appearance). */
export interface AdminPlatformTheme {
  theme: ThemeId;
  /** True when nobody has saved a theme yet. */
  isDefault: boolean;
  canEdit: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

const platformThemeParser: Parser<AdminPlatformTheme> = {
  safeParse(input) {
    const v = input as Partial<AdminPlatformTheme> | null;
    if (v === null || typeof v !== "object" || !isThemeId(v.theme) || typeof v.canEdit !== "boolean" || typeof v.isDefault !== "boolean") return { success: false };
    return { success: true, data: { theme: v.theme, isDefault: v.isDefault, canEdit: v.canEdit, updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : null, updatedBy: typeof v.updatedBy === "string" ? v.updatedBy : null } };
  },
};

export function getPlatformTheme(signal?: AbortSignal): Promise<AdminPlatformTheme> {
  return call("/api/platform-theme", platformThemeParser, { signal });
}

/** Saves the default theme (owner level only; anyone else gets 403). */
export function updatePlatformTheme(theme: ThemeId): Promise<AdminPlatformTheme> {
  return call("/api/platform-theme", platformThemeParser, { method: "PUT", body: JSON.stringify({ theme }) });
}

/** Sprint 15 phase 5: the platform's default font pairing (Settings, Platform theme). */
export interface AdminPlatformFont {
  font: FontId;
  /** True when nobody has saved a pairing yet. */
  isDefault: boolean;
  canEdit: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

const platformFontParser: Parser<AdminPlatformFont> = {
  safeParse(input) {
    const v = input as Partial<AdminPlatformFont> | null;
    if (v === null || typeof v !== "object" || !isFontId(v.font) || typeof v.canEdit !== "boolean" || typeof v.isDefault !== "boolean") return { success: false };
    return { success: true, data: { font: v.font, isDefault: v.isDefault, canEdit: v.canEdit, updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : null, updatedBy: typeof v.updatedBy === "string" ? v.updatedBy : null } };
  },
};

export function getPlatformFont(signal?: AbortSignal): Promise<AdminPlatformFont> {
  return call("/api/platform-font", platformFontParser, { signal });
}

/** Saves the default font pairing (owner level only; anyone else gets 403). */
export function updatePlatformFont(font: FontId): Promise<AdminPlatformFont> {
  return call("/api/platform-font", platformFontParser, { method: "PUT", body: JSON.stringify({ font }) });
}

/** The platform's headline numbers: stores, sellers, ledger totals, and outbox health, in one call. */
export function getOverview(signal?: AbortSignal): Promise<AdminOverview> {
  return call("/api/overview", adminOverviewSchema as Parser<AdminOverview>, { signal });
}

// ---------------------------------------------------------------------------------------------------------------------
// Sprint 4 EP-05.US03, US06: payouts and the commission report

export function listPayoutBalances(page: number, q: string, signal?: AbortSignal): Promise<PayoutBalanceList> {
  const params = new URLSearchParams({ limit: "20" });
  if (page > 1) params.set("page", String(page));
  if (q !== "") params.set("q", q);
  return call("/api/payouts/balances?" + params.toString(), payoutBalanceListSchema as Parser<PayoutBalanceList>, { signal });
}

export function listPayoutHistory(page: number, status: string, signal?: AbortSignal): Promise<PayoutList> {
  const params = new URLSearchParams({ limit: "20" });
  if (page > 1) params.set("page", String(page));
  if (status !== "") params.set("status", status);
  return call("/api/payouts?" + params.toString(), payoutListSchema as Parser<PayoutList>, { signal });
}

/** Records that a store was paid its whole balance. expectedBalance is the balance the operator saw. */
export function createPayout(input: { storeId: string; expectedBalance: number; method: string; reference: string; note: string }): Promise<PayoutRow> {
  const body = { ...input, note: input.note.trim() === "" ? null : input.note.trim(), reference: input.reference.trim() };
  return call("/api/payouts", payoutRowSchema as Parser<PayoutRow>, { method: "POST", body: JSON.stringify(body) }, (payload) => (payload as { payout?: unknown } | null)?.payout);
}

export function voidPayout(id: string, reason: string): Promise<PayoutRow> {
  return call(
    "/api/payouts/" + encodeURIComponent(id) + "/void",
    payoutRowSchema as Parser<PayoutRow>,
    { method: "POST", body: JSON.stringify({ reason }) },
    (payload) => (payload as { payout?: unknown } | null)?.payout,
  );
}

/** Finish or release a payout stuck in pending_settle. */
export function finishPayout(id: string): Promise<PayoutRow> {
  return call(
    "/api/payouts/" + encodeURIComponent(id) + "/finish",
    payoutRowSchema as Parser<PayoutRow>,
    { method: "POST" },
    (payload) => (payload as { payout?: unknown } | null)?.payout,
  );
}

/** The full payout account of a store. Audited by the backend on every call; the caller keeps it on screen only while needed. */
export function fetchPayoutDetails(storeId: string): Promise<PayoutFullDetails> {
  return call(
    "/api/payouts/details",
    payoutFullDetailsSchema as Parser<PayoutFullDetails>,
    { method: "POST", body: JSON.stringify({ storeId }) },
    (payload) => (payload as { details?: unknown } | null)?.details,
  );
}

export function getCommissionReport(input: { storeId: string; period: ReportPeriodValue; from: string; to: string }, signal?: AbortSignal): Promise<CommissionReport> {
  return call(
    "/api/commission/report?" + reportQuery(input),
    commissionReportSchema as Parser<CommissionReport>,
    { signal },
    (payload) => (payload as { report?: unknown } | null)?.report,
  );
}

/** The link of the CSV download of the same report. */
export function commissionReportCsvUrl(input: { storeId: string; period: ReportPeriodValue; from: string; to: string }): string {
  return "/api/commission/report?" + reportQuery(input, "csv");
}

// ---------------------------------------------------------------------------------------------------------------------
// Sprint 5 EP-21.US01.T05 (D-108): review moderation


/** The answers are checked by the backends; here only that an object came back. */
const looseReviews = {
  safeParse(input: unknown): { success: true; data: ModerationReviewList } | { success: false } {
    const docs = (input as { docs?: unknown } | null)?.docs;
    return Array.isArray(docs) ? { success: true, data: input as ModerationReviewList } : { success: false };
  },
};

const looseReview = {
  safeParse(input: unknown): { success: true; data: ModerationReview } | { success: false } {
    return input !== null && typeof input === "object" && typeof (input as { reviewId?: unknown }).reviewId === "string" ? { success: true, data: input as ModerationReview } : { success: false };
  },
};

export function listModerationReviews(state: ReviewListState, signal?: AbortSignal): Promise<ModerationReviewList> {
  return call("/api/reviews?" + reviewStateToQuery(state, true), looseReviews, { signal });
}

/** Hides (with a reason) or shows again one review. */
export function runReviewAction(action: ReviewAction, reviewId: string, reason: string): Promise<ModerationReview> {
  return call("/api/reviews/" + action, looseReview, { method: "POST", body: JSON.stringify(action === "unhide" ? { reviewId } : { reviewId, reason }) });
}

// ---------------------------------------------------------------------------------------------------------------------
// Sprint 6 EP-14 (S6-B4, D-118): manual subscription payments

export function listSubscriptionPayments(state: PaymentListState, signal?: AbortSignal): Promise<AdminPaymentList> {
  return call("/api/subscription-payments?" + paymentApiQuery(state), adminPaymentListSchema as Parser<AdminPaymentList>, { signal });
}

/** Confirm (with the amount seen and a reason), reject or void (with a reason) one payment. The id is the path's. */
export function runPaymentAction(action: PaymentAction, paymentId: string, body: { amountRs?: number; reason: string }): Promise<AdminPaymentWriteResponse> {
  return call("/api/subscription-payments/" + encodeURIComponent(paymentId) + "/" + action, adminPaymentWriteResponseSchema as Parser<AdminPaymentWriteResponse>, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// Sprint 6 EP-12 (S6-B5): the read-only orders view (safe fields only).
export function listOrders(state: OrderListState, signal?: AbortSignal): Promise<AdminOrderList> {
  return call("/api/orders?" + orderStateToQuery(state, true), adminOrderListSchema as Parser<AdminOrderList>, { signal });
}

export function getOrder(id: string, signal?: AbortSignal): Promise<AdminOrderDetail> {
  return call("/api/orders/" + encodeURIComponent(id), adminOrderDetailResponseSchema as Parser<{ order: AdminOrderDetail }>, { signal }, (p) => p).then((r) => r.order);
}

// Sprint 6 (S6-B6, D-118): admin users and levels (owner level only; the server refuses anyone else).
export function listAdminUsers(signal?: AbortSignal): Promise<{ users: AdminUser[] }> {
  return call("/api/users", adminUserListSchema as Parser<{ users: AdminUser[] }>, { signal });
}

export function inviteAdminUser(body: { name: string; email: string; adminLevel: string }): Promise<{ user: AdminUser }> {
  return call("/api/users", adminUserResponseSchema as Parser<{ user: AdminUser }>, { method: "POST", body: JSON.stringify(body) });
}

export function runUserAction(action: "level" | "disable" | "enable", id: string, body: { reason: string; adminLevel?: string }): Promise<{ user: AdminUser }> {
  return call("/api/users/" + encodeURIComponent(id) + "/" + action, adminUserResponseSchema as Parser<{ user: AdminUser }>, { method: "POST", body: JSON.stringify(body) });
}

// Sprint 6 (S6-B7): retries and the retention run.
type RetryResult = { requested: number; retried: number; skipped: number };

export function retryDeadEvents(ids: string[]): Promise<RetryResult> {
  return call("/api/sync/retry", retryResponseSchema as Parser<RetryResult>, { method: "POST", body: JSON.stringify({ ids }) });
}

export function listFailedEmails(signal?: AbortSignal): Promise<{ docs: FailedEmailRow[]; totalDocs: number }> {
  return call("/api/notifications/failed", failedEmailListSchema as Parser<{ docs: FailedEmailRow[]; totalDocs: number }>, { signal });
}

export function retryFailedEmails(ids: string[]): Promise<RetryResult> {
  return call("/api/notifications/retry", retryResponseSchema as Parser<RetryResult>, { method: "POST", body: JSON.stringify({ ids }) });
}

/** The retention run: a dry run unless apply is true. */
export function runRetentionNow(apply: boolean): Promise<RetentionRunResponse> {
  return call("/api/retention", retentionRunResponseSchema as Parser<RetentionRunResponse>, { method: "POST", body: JSON.stringify(apply ? { apply: true } : {}) });
}

// Sprint 8 (S8-B6): the read-only referrals view.
export function listReferrals(state: ReferralListState, signal?: AbortSignal): Promise<AdminReferralList> {
  return call("/api/referrals?" + referralStateToQuery(state), adminReferralListSchema as Parser<AdminReferralList>, { signal });
}

// Sprint 8 (S8-B7): the overview's visits and orders per day.
export function getTraffic(signal?: AbortSignal): Promise<AdminTraffic> {
  return call("/api/overview/traffic", adminTrafficSchema as Parser<AdminTraffic>, { signal });
}
