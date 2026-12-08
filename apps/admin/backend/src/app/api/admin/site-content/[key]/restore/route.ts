import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { mayWrite, restoreAsDraft } from '@/lib/admin-site-content';
import { SITE_FORBIDDEN_SECTION, keyOf, readRestore, viewResponse, type KeyContext } from '@/lib/admin-site-content-http';
import { authorizeAdmin, requirePolicy } from '@/lib/admin-session';
import { assertCan } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/site-content/:key/restore. Copies a published version into the DRAFT (nothing changes on the site until the admin publishes it). Body
 * { revision, version }. Capability content.write, with the same per-section rule as saving. Audited with the same rollback.
 *
 *   200 the editor's page   403 not this section   404 no such section or version   409 changed meanwhile
 */
export async function POST(request: Request, context: KeyContext): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'content.write');
    const key = await keyOf(context);
    if (!mayWrite(admin, key)) throw new AdminHttpError(403, SITE_FORBIDDEN_SECTION, 'CAPABILITY_REQUIRED');
    requirePolicy(() => assertCan('admin', 'update', 'siteContent', ['draft', 'revision', 'updatedBy']));

    const body = await readRestore(request);
    if (body instanceof Response) return body;
    return await viewResponse(key, await restoreAsDraft(key, body.revision, body.version, admin), admin);
  } catch (err) {
    return errorResponse(err);
  }
}
