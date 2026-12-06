import "server-only";

import { z } from "zod";

/** Cache tag of the platform payments read. A change of the platform's card switch is picked up within the TTL (the backend keeps the answer a minute too). */
export const PLATFORM_PAYMENTS_TAG = "platform-payments";
const READ_TIMEOUT_MS = 4000;

const answerSchema = z.object({ cardCheckout: z.boolean() });

/**
 * Sprint 15 phase 1 (card wording): whether the platform takes card checkout, from the seller backend's public endpoint (GET /api/storefront/v1/platform-payments), which answers
 * with the very check the checkout uses. It FAILS CLOSED: if the backend is down, slow, rate limited or answers anything else, this is false and the marketing site keeps to
 * Cash on Delivery wording, the one thing that is true whatever the switch is. It never throws.
 */
export async function loadCardCheckout(): Promise<boolean> {
  try {
    const base = (process.env.SELLER_BACKEND_API_URL || "http://localhost:4001").replace(/\/+$/, "");
    const response = await fetch(base + "/api/storefront/v1/platform-payments", {
      headers: { accept: "application/json" },
      next: { revalidate: 60, tags: [PLATFORM_PAYMENTS_TAG] },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!response.ok) return false;
    const body = (await response.json()) as { data?: unknown };
    const parsed = answerSchema.safeParse(body?.data);
    return parsed.success && parsed.data.cardCheckout === true;
  } catch {
    return false;
  }
}
