import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { cardPaymentsAvailable } from '@/lib/storefront/card-config';
import { storefrontFailure } from '@/lib/storefront/preview-request';
import { PLATFORM_PAYMENTS_LIMIT, enforceRateLimit } from '@/lib/storefront/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The marketing site keeps this answer for the same minute, so a switch change reaches its pages within about a minute. */
const PAYMENTS_CACHE_HEADERS = { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } as const;

/**
 * GET /api/storefront/v1/platform-payments (Sprint 15 phase 1, card wording)
 *
 * Public: no session, no store. { data: { cardCheckout } }: whether the PLATFORM offers card checkout at all, by the very check the checkout uses
 * (cardPaymentsAvailable: CARD_CHECKOUT_ENABLED plus the Stripe settings, lib/storefront/card-config.ts). It says nothing about any one store: a seller can still turn card off for
 * their own store. The marketing site reads it so that it mentions card payment only while the platform really takes card. No secret and no setting value leaves, only the boolean.
 *
 *   429 RATE_LIMITED
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    await enforceRateLimit(PLATFORM_PAYMENTS_LIMIT, 'platform', request.headers);
    return NextResponse.json({ data: { cardCheckout: cardPaymentsAvailable() } }, { headers: PAYMENTS_CACHE_HEADERS });
  } catch (err) {
    return storefrontFailure(err, false);
  }
}
