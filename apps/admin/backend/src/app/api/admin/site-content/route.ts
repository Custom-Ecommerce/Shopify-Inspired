import { errorResponse } from '@/lib/admin-auth';
import { listSummaries } from '@/lib/admin-site-content';
import { sectionGroups } from '@/lib/admin-site-content-http';
import { authorizeAdmin, NO_STORE, requirePolicy } from '@/lib/admin-session';
import { assertCan } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/site-content (Sprint 15 phase 3). Every section of the marketing site with where it stands (Not set, Draft changes, Published), who saved and
 * who published it last and when, and what this admin may do with it. Capability content.read (every level has it).
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const admin = await authorizeAdmin(request, 'content.read');
    requirePolicy(() => assertCan('admin', 'read', 'siteContent'));
    return Response.json({ sections: await listSummaries(admin), groups: sectionGroups() }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
