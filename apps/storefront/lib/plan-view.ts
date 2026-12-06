import type { PublicPlan } from "@markaz/contracts/plans";
import { formatPKR } from "./format";

/**
 * Sprint 15 phase 1: the pricing page shows the plans an admin keeps in the platform (GET /api/storefront/v1/plans), never typed copy. This file is the
 * pure part: it turns a plan into what the page prints. No server code here, so it is tested on its own (apps/seller/backend/test/marketing-plans-view.test.ts).
 */

/** What loading the plans came to. "unavailable" is the backend not answering; it is told to the visitor, never replaced by made-up plans. */
export type PlanLoad = { status: "ok"; plans: PublicPlan[] } | { status: "unavailable" };

export interface PlanCardView {
  key: string;
  name: string;
  /** "Free" for 0, else "Rs 2,500". */
  priceText: string;
  /** "/ month" when there is a price to be per month. */
  perText: string | null;
  /** The lines on the card: worked out from the plan's real limits, never from the free-text feature lines an admin may have typed (those are not checked against the product). */
  features: readonly string[];
  isFree: boolean;
}

export function priceText(priceRs: number): string {
  return priceRs === 0 ? "Free" : formatPKR(priceRs);
}

/** "Up to 10 products", "Unlimited products", "3 stores", "1 store", "3 staff seats", "3 API keys", "Custom domain". A limit of 0 or no custom domain is simply not listed. */
export function limitLines(limits: PublicPlan["limits"]): string[] {
  const lines: string[] = [];
  lines.push(limits.products === null ? "Unlimited products" : `Up to ${limits.products} ${limits.products === 1 ? "product" : "products"}`);
  lines.push(limits.stores === null ? "Unlimited stores" : `${limits.stores} ${limits.stores === 1 ? "store" : "stores"}`);
  if (limits.staffSeats === null || limits.staffSeats > 0) lines.push(limits.staffSeats === null ? "Unlimited staff seats" : `${limits.staffSeats} staff ${limits.staffSeats === 1 ? "seat" : "seats"}`);
  if (limits.apiKeys === null || limits.apiKeys > 0) lines.push(limits.apiKeys === null ? "Unlimited API keys" : `${limits.apiKeys} API ${limits.apiKeys === 1 ? "key" : "keys"}`);
  if (limits.customDomain) lines.push("Custom domain");
  return lines;
}

export function toPlanCard(plan: PublicPlan): PlanCardView {
  return {
    key: plan.key,
    name: plan.name,
    priceText: priceText(plan.priceRs),
    perText: plan.priceRs > 0 ? "/ month" : null,
    features: limitLines(plan.limits),
    isFree: plan.priceRs === 0,
  };
}

/** A count limit as words: null is unlimited. `noneWord` is what 0 reads as ("None" for staff seats and API keys). */
export function limitText(limit: number | null, noneWord = "0"): string {
  if (limit === null) return "Unlimited";
  if (limit === 0) return noneWord;
  return String(limit);
}

export interface ComparisonRowView {
  label: string;
  /** One cell per plan, in the order of the plans. */
  values: readonly string[];
}

/** The comparison table: every cell is a real limit or price of the plan. */
export function toComparisonRows(plans: readonly PublicPlan[]): ComparisonRowView[] {
  return [
    { label: "Price per month", values: plans.map((plan) => priceText(plan.priceRs)) },
    { label: "Stores", values: plans.map((plan) => limitText(plan.limits.stores)) },
    { label: "Products", values: plans.map((plan) => limitText(plan.limits.products)) },
    { label: "Staff seats", values: plans.map((plan) => limitText(plan.limits.staffSeats, "None")) },
    { label: "API keys", values: plans.map((plan) => limitText(plan.limits.apiKeys, "None")) },
    { label: "Custom domain", values: plans.map((plan) => (plan.limits.customDomain ? "Yes" : "No")) },
  ];
}
