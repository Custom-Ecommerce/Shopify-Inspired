import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { PublishBlocked, mayPublish, publishSection } from '@/lib/admin-site-content';
import { SITE_FORBIDDEN_PUBLISH, blockedResponse, keyOf, readRevision, viewResponse, type KeyContext } from '@/lib/admin-site-content-http';
import { authorizeAdmin, requirePolicy } from '@/lib/admin-session';
import { assertCan } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/site-content/:key/publish. Puts the draft live. Body { revision }. Capability content.publish; a legal document also needs legal.publish (owner
 * only). Refused with 422 PUBLISH_BLOCKED and the list of problems (banned claims, missing English text, a testimonial without consent, a picture without alt text,
 * an empty legal document). Audited; if the audit entry cannot be written the section is put back. The answer says whether the marketing site was told to refresh
 * (revalidated); when it was not, the site picks the change up within a minute.
 *
 *   200 the editor's page   403 not this level   404 no such section   409 changed meanwhile   422 nothing to publish, or blocked
 */
export async function POST(request: Request, context: KeyContext): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'content.publish');
    const key = await keyOf(context);
    if (!mayPublish(admin, key)) throw new AdminHttpError(403, SITE_FORBIDDEN_PUBLISH, 'CAPABILITY_REQUIRED');
    requirePolicy(() => assertCan('admin', 'update', 'siteContent', ['draft', 'published', 'revision', 'publishedVersion', 'publishedBy', 'publishedAt']));
    requirePolicy(() => assertCan('admin', 'create', 'siteContentVersions', ['key', 'version', 'content', 'publishedBy', 'publishedAt']));

    const revision = await readRevision(request);
    if (revision instanceof Response) return revision;
    try {
      const result = await publishSection(key, revision, admin);
      return await viewResponse(key, result.row, admin, { changed: result.changed, revalidated: result.revalidated });
    } catch (err) {
      if (err instanceof PublishBlocked) return blockedResponse(err);
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}
