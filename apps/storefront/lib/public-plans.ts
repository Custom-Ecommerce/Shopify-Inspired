import "server-only";

import { publicPlanListSchema } from "@markaz/contracts/plans";
import type { PlanLoad } from "@/lib/plan-view";

/** Cache tag of the plans read. An admin's change is picked up within the TTL (the backend keeps the answer a minute too). */
export const PUBLIC_PLANS_TAG = "public-plans";
const READ_TIMEOUT_MS = 4000;

/**
 * Sprint 15 phase 1: the active plans for the pricing page, from the public endpoint of the seller backend (a cached read, one minute). Any failure (the
 * backend is down, slow, rate limited or answers something that is not a plan list) is { status: "unavailable" }: this never throws, and the page then
 * says so plainly instead of showing plans it cannot vouch for.
 */
export async function loadPublicPlans(): Promise<PlanLoad> {
  try {
    const base = (process.env.SELLER_BACKEND_API_URL || "http://localhost:4001").replace(/\/+$/, "");
    const response = await fetch(base + "/api/storefront/v1/plans", {
      headers: { accept: "application/json" },
      next: { revalidate: 60, tags: [PUBLIC_PLANS_TAG] },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!response.ok) return { status: "unavailable" };
    const body = (await response.json()) as { data?: unknown };
    const parsed = publicPlanListSchema.safeParse(body?.data);
    if (!parsed.success) return { status: "unavailable" };
    return { status: "ok", plans: [...parsed.data.plans].sort((a, b) => a.sortOrder - b.sortOrder || a.priceRs - b.priceRs) };
  } catch {
    return { status: "unavailable" };
  }
}
