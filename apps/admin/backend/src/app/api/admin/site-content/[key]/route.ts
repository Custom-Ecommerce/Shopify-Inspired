import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { findRow, mayWrite, saveDraft } from '@/lib/admin-site-content';
import { SITE_FORBIDDEN_SECTION, keyOf, readSave, viewResponse, type KeyContext } from '@/lib/admin-site-content-http';
import { authorizeAdmin, requirePolicy } from '@/lib/admin-session';
import { assertCan } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/site-content/:key. One section for its editor: the content to edit, what is live, the versions kept, and what this admin may do. */
export async function GET(request: Request, context: KeyContext): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'content.read');
    requirePolicy(() => assertCan('admin', 'read', 'siteContent'));
    const key = await keyOf(context);
    return await viewResponse(key, await findRow(key), admin);
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * PUT /api/admin/site-content/:key. Saves the DRAFT. Body { revision, content }: the revision the editor loaded (a clash is 409) and the section's content as the
 * editor holds it. A draft may be unfinished (required text is checked when it is published); its shape must be right (lengths, plain text, https addresses, no
 * unknown fields). Capability content.write, and customer support may save only the FAQ and support sections. Audited; if the audit entry cannot be written the
 * draft is put back.
 *
 *   200 the editor's page   400 JSON   403 not this section   404 no such section   409 changed meanwhile   422 a field is wrong
 */
export async function PUT(request: Request, context: KeyContext): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'content.write');
    const key = await keyOf(context);
    if (!mayWrite(admin, key)) throw new AdminHttpError(403, SITE_FORBIDDEN_SECTION, 'CAPABILITY_REQUIRED');
    requirePolicy(() => assertCan('admin', 'update', 'siteContent', ['draft', 'revision', 'updatedBy']));

    const body = await readSave(key, request);
    if (body instanceof Response) return body;

    const row = await saveDraft(key, body.revision, body.content, admin);
    return await viewResponse(key, row, admin);
  } catch (err) {
    return errorResponse(err);
  }
}
