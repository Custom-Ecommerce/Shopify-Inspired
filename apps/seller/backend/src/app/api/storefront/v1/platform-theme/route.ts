import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { assertCan } from '@/lib/services';
import { platformAppearance } from '@/lib/storefront/platform-theme';
import { storefrontFailure } from '@/lib/storefront/preview-request';
import { PLATFORM_THEME_LIMIT, enforceRateLimit } from '@/lib/storefront/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A change reaches the portals, the console and the marketing site within about a minute (they cache the answer for the same time and drop it on a change). */
const THEME_CACHE_HEADERS = { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } as const;

/**
 * GET /api/storefront/v1/platform-theme (Sprint 15a)
 *
 * Public: no session, no store. { data: { theme, font } }: the ids of the platform's default theme and (phase 5) font pairing (amber-minimal and classic
 * when nobody chose one, or when the setting cannot be read: the answer is always usable). Nothing else about the platform leaves.
 *
 *   429 RATE_LIMITED
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    assertCan('system', 'read', 'platformSettings');
    await enforceRateLimit(PLATFORM_THEME_LIMIT, 'platform', request.headers);
    return NextResponse.json({ data: await platformAppearance() }, { headers: THEME_CACHE_HEADERS });
  } catch (err) {
    return storefrontFailure(err, false);
  }
}
