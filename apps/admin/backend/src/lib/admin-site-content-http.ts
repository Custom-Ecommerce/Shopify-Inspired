import * as contractsNs from '@markaz/contracts';
import { AdminHttpError } from '@/lib/admin-auth';
import { NO_STORE } from '@/lib/admin-session';
import { PublishBlocked, isKey, sectionView, type SectionKey, type SectionRow, type Who } from '@/lib/admin-site-content';
import { unwrapCjs } from '@/lib/cjs';

/** What the Site content routes share, kept out of the route files (a Next route file exports only its handlers). */

const contracts = unwrapCjs(contractsNs) as typeof contractsNs;

export const SITE_FORBIDDEN_SECTION = 'Your level cannot change this section';
export const SITE_FORBIDDEN_PUBLISH = 'Your level cannot publish this section';

export interface KeyContext {
  params: Promise<{ key: string }>;
}

export async function keyOf(context: KeyContext): Promise<SectionKey> {
  const { key } = await context.params;
  if (!isKey(key)) throw new AdminHttpError(404, 'There is no such section');
  return key;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AdminHttpError(400, 'Body must be JSON');
  }
}

/** A 422 with the field paths, the same shape every admin form reads. */
export function invalid(issues: Array<{ path: string; message: string }>): Response {
  return Response.json({ error: 'Invalid request', issues }, { status: 422, headers: NO_STORE });
}

/** The body { revision } of a publish or an unpublish. */
export async function readRevision(request: Request): Promise<number | Response> {
  const parsed = contracts.siteRevisionRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error.issues.map((issue) => ({ path: issue.path.map(String).join('.') || 'body', message: issue.message })));
  return parsed.data.revision;
}

/** The body { revision, content } of a draft save, content checked against the section's shape. */
export async function readSave(key: SectionKey, request: Request): Promise<{ revision: number; content: Record<string, unknown> } | Response> {
  const body = contracts.siteSaveRequestSchema.safeParse(await readJson(request));
  if (!body.success) return invalid(body.error.issues.map((issue) => ({ path: issue.path.map(String).join('.') || 'body', message: issue.message })));
  const content = contracts.parseSiteContent(key, body.data.content);
  if (!content.ok) return invalid(content.issues);
  return { revision: body.data.revision, content: content.content };
}

/** The body { revision, version } of a restore. */
export async function readRestore(request: Request): Promise<{ revision: number; version: number } | Response> {
  const parsed = contracts.siteRestoreRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error.issues.map((issue) => ({ path: issue.path.map(String).join('.') || 'body', message: issue.message })));
  return parsed.data;
}

export const sectionGroups = (): string[] => [...contracts.SITE_SECTION_GROUPS];

/** The refusal of a publish: every problem with the field it belongs to, so the editor can mark them. */
export function blockedResponse(blocked: PublishBlocked): Response {
  return Response.json(
    { error: 'This section cannot be published yet. Fix the problems listed.', code: 'PUBLISH_BLOCKED', issues: blocked.issues },
    { status: 422, headers: NO_STORE },
  );
}

/** The editor's page after a write, with what the write did when it matters. */
export async function viewResponse(key: SectionKey, row: SectionRow, admin: Who, extra: Record<string, unknown> = {}): Promise<Response> {
  return Response.json({ ...(await sectionView(key, row, admin)), ...extra }, { status: 200, headers: NO_STORE });
}
