import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { mayPublish, unpublishSection } from '@/lib/admin-site-content';
import { SITE_FORBIDDEN_PUBLISH, keyOf, readRevision, viewResponse, type KeyContext } from '@/lib/admin-site-content-http';
import { authorizeAdmin, requirePolicy } from '@/lib/admin-session';
import { assertCan } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/site-content/:key/unpublish. Takes the section off the marketing site (the site hides it). Body { revision }. Same capability as publishing it
 * (a legal document needs legal.publish). The versions stay, and the content stays as the draft, so it can be published again. Audited with the same rollback.
 *
 *   200 the editor's page   403 not this level   404 no such section   409 changed meanwhile   422 not published
 */
export async function POST(request: Request, context: KeyContext): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'content.publish');
    const key = await keyOf(context);
    if (!mayPublish(admin, key)) throw new AdminHttpError(403, SITE_FORBIDDEN_PUBLISH, 'CAPABILITY_REQUIRED');
    requirePolicy(() => assertCan('admin', 'update', 'siteContent', ['draft', 'published', 'revision', 'publishedBy', 'publishedAt']));

    const revision = await readRevision(request);
    if (revision instanceof Response) return revision;
    const result = await unpublishSection(key, revision, admin);
    return await viewResponse(key, result.row, admin, { changed: result.changed, revalidated: result.revalidated });
  } catch (err) {
    return errorResponse(err);
  }
}
