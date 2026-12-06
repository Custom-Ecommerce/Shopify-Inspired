import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { listMarketingPlans } from '@/lib/plans';
import { storefrontFailure } from '@/lib/storefront/preview-request';
import { PLATFORM_PLANS_LIMIT, enforceRateLimit } from '@/lib/storefront/rate-limit';
import { connectSellerDb } from '@/lib/mongo';
import { databaseUnavailable } from '@/lib/storefront/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A plan an admin changes reaches the pricing page within about a minute (the marketing server keeps the answer for the same time). */
const PLANS_CACHE_HEADERS = { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } as const;

/**
 * GET /api/storefront/v1/plans (Sprint 15 phase 1)
 *
 * Public: no session, no store. { data: { plans } }: the active subscription plans exactly as a signed-in seller reads them at GET /api/plans (key, name,
 * priceRs in whole rupees, interval, limits, features, sortOrder), so the marketing site's pricing page shows the real plans and never typed copy.
 * No Stripe id, no revision, no archive data leaves.
 *
 *   429 RATE_LIMITED
 *   503 STOREFRONT_UNAVAILABLE  the database is unavailable
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    await enforceRateLimit(PLATFORM_PLANS_LIMIT, 'platform', request.headers);
    await connectSellerDb().catch(() => {
      throw databaseUnavailable();
    });
    const plans = await listMarketingPlans();
    return NextResponse.json({ data: { plans } }, { headers: PLANS_CACHE_HEADERS });
  } catch (err) {
    return storefrontFailure(err, false);
  }
}
