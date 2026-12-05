import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { assertCan } from '@/lib/services';
import { platformBannerForStore } from '@/lib/storefront/platform-banner';
import { PREVIEW_RESPONSE_HEADERS, isPreviewRequest, storefrontFailure } from '@/lib/storefront/preview-request';
import { PLATFORM_BANNER_LIMIT, enforceRateLimit } from '@/lib/storefront/rate-limit';
import { loadActiveStore } from '@/lib/storefront/store-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A change or a switch-off reaches shoppers within about a minute. */
const BANNER_CACHE_HEADERS = { 'Cache-Control': 'public, max-age=60' } as const;

/**
 * GET /api/storefront/v1/stores/:id/platform-banner (S11-B9c, D-132)
 *
 * Public: no session. The platform's announcement bar for one active store: { data: null } when it is switched off, outside its dates or not for the
 * store owner's plan, else only the fields to draw. A seller's preview also answers for a pending store.
 *
 *   404 STORE_NOT_FOUND   malformed or unknown store id
 *   403 STORE_NOT_ACTIVE  the store exists but is not serving
 *   429 RATE_LIMITED
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  let preview = false;
  try {
    const { id } = await context.params;
    preview = await isPreviewRequest(request, id);
    // The settings are read by the platform for the shopper; only the public fields of the banner leave (publicPlatformBannerSchema is strict).
    assertCan('system', 'read', 'platformSettings');
    await loadActiveStore(id, { preview });
    await enforceRateLimit(PLATFORM_BANNER_LIMIT, id, request.headers);
    const data = await platformBannerForStore(id);
    return NextResponse.json({ data }, { headers: preview ? PREVIEW_RESPONSE_HEADERS : BANNER_CACHE_HEADERS });
  } catch (err) {
    return storefrontFailure(err, preview);
  }
}
