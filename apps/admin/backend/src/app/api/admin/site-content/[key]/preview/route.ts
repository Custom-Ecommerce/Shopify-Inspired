import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { previewLink } from '@/lib/admin-site-content';
import { keyOf, type KeyContext } from '@/lib/admin-site-content-http';
import { authorizeAdmin, NO_STORE, requirePolicy } from '@/lib/admin-session';
import { assertCan } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/site-content/:key/preview. A link that opens the real marketing page of this section with the DRAFT content, for 15 minutes. The link carries a
 * token signed with SITE_CONTENT_PREVIEW_SECRET (the same value on the seller backend); the marketing page marks itself "Preview" and is never indexed.
 * Capability content.read. 503 when the preview settings (SITE_CONTENT_PREVIEW_SECRET, STOREFRONT_URL) are missing.
 */
export async function POST(request: Request, context: KeyContext): Promise<Response> {
  try {
    await authorizeAdmin(request, 'content.read');
    requirePolicy(() => assertCan('admin', 'read', 'siteContent'));
    const key = await keyOf(context);
    const link = previewLink(key);
    if (link === null) throw new AdminHttpError(503, 'Preview is not set up on this server (SITE_CONTENT_PREVIEW_SECRET and STOREFRONT_URL).', 'PREVIEW_NOT_CONFIGURED');
    return Response.json(link, { status: 200, headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
