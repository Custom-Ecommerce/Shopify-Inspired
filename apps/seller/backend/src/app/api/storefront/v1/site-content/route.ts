import type { NextRequest } from 'next/server';
import { connectSellerDb } from '@/lib/mongo';
import { databaseUnavailable } from '@/lib/storefront/errors';
import { storefrontFailure } from '@/lib/storefront/preview-request';
import { PLATFORM_SITE_CONTENT_LIMIT, enforceRateLimit } from '@/lib/storefront/rate-limit';
import { etagMatches, readPublishedSiteContent, siteContentBody } from '@/lib/storefront/site-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A publish reaches the marketing site within about a minute even if its revalidation call is lost (the marketing server keeps the answer for the same time). */
const CACHE_HEADERS = { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } as const;

/**
 * GET /api/storefront/v1/site-content (Sprint 15 phase 3)
 *
 * Public: no session, no store. { data: { sections, publishedAt } }: the PUBLISHED copy of every section of the marketing site that has one (a section nobody
 * published is absent, and the site hides it; only an answer with no section at all sends the site to its bundled copy). Only public fields: no draft, no revision, no editor, no history. An ETag lets a repeat
 * request be answered 304.
 *
 *   304 not changed   429 RATE_LIMITED   503 STOREFRONT_UNAVAILABLE  the database is unavailable
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    await enforceRateLimit(PLATFORM_SITE_CONTENT_LIMIT, 'platform', request.headers);
    await connectSellerDb().catch(() => {
      throw databaseUnavailable();
    });
    const content = await readPublishedSiteContent().catch((err: unknown) => {
      console.error('[seller-backend] site content could not be read', { message: err instanceof Error ? err.message : 'unknown' });
      throw databaseUnavailable();
    });
    const { body, etag } = siteContentBody(content);
    if (etagMatches(request.headers.get('if-none-match'), etag)) return new Response(null, { status: 304, headers: { ...CACHE_HEADERS, ETag: etag } });
    return new Response(body, { status: 200, headers: { ...CACHE_HEADERS, ETag: etag, 'Content-Type': 'application/json' } });
  } catch (err) {
    return storefrontFailure(err, false);
  }
}
