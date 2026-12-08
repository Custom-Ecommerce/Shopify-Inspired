import type { NextRequest } from 'next/server';
import * as previewNs from '@markaz/platform-kit/site-preview';
import { unwrapCjs } from '@/lib/cjs';
import { connectSellerDb } from '@/lib/mongo';
import { StorefrontHttpError, databaseUnavailable } from '@/lib/storefront/errors';
import { storefrontFailure } from '@/lib/storefront/preview-request';
import { PLATFORM_SITE_PREVIEW_LIMIT, enforceRateLimit } from '@/lib/storefront/rate-limit';
import { readPreviewSiteContent, siteContentBody } from '@/lib/storefront/site-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const kit = unwrapCjs(previewNs) as typeof previewNs;

/** A draft must never be kept by anything: not a browser, not a proxy, not the marketing server's data cache. */
const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', Vary: kit.SITE_PREVIEW_HEADER } as const;

/**
 * GET /api/storefront/v1/site-content/preview (Sprint 15 phase 3)
 *
 * The DRAFT copy of the marketing site's content (each section's draft where it has one, its published copy otherwise), for the admin console's Preview. It answers
 * only when the request carries a valid, unexpired token signed with SITE_CONTENT_PREVIEW_SECRET (the admin backend mints it) in the x-site-content-preview header.
 * Anything else, including a missing secret on this server, is 404, so the route reveals nothing about itself.
 *
 *   404 no valid token   429 RATE_LIMITED   503 STOREFRONT_UNAVAILABLE
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    await enforceRateLimit(PLATFORM_SITE_PREVIEW_LIMIT, 'platform', request.headers);
    const token = request.headers.get(kit.SITE_PREVIEW_HEADER);
    if (!kit.verifySitePreviewToken(process.env.SITE_CONTENT_PREVIEW_SECRET, token)) throw new StorefrontHttpError(404, 'PAGE_NOT_FOUND', 'Not found');
    await connectSellerDb().catch(() => {
      throw databaseUnavailable();
    });
    const content = await readPreviewSiteContent().catch((err: unknown) => {
      console.error('[seller-backend] the site content preview could not be read', { message: err instanceof Error ? err.message : 'unknown' });
      throw databaseUnavailable();
    });
    return new Response(siteContentBody(content).body, { status: 200, headers: { ...PRIVATE_HEADERS, 'Content-Type': 'application/json' } });
  } catch (err) {
    const response = storefrontFailure(err, true);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }
}
