import { createHash } from 'node:crypto';
import * as contractsNs from '@markaz/contracts';
import * as revalidateNs from '@markaz/platform-kit/revalidate';
import * as previewNs from '@markaz/platform-kit/site-preview';
import * as themesNs from '@markaz/platform-kit/themes';
import { AdminHttpError } from '@/lib/admin-auth';
import { unwrapCjs } from '@/lib/cjs';
import { SiteContent, SiteContentVersion, User, adminCan, adminCapabilities, writeAuditLog } from '@/lib/workspace';

/**
 * Sprint 15 phase 3: everything the "Site content" routes need besides the request. The marketing site's words and pictures are sections (one document each,
 * key unique), each with a draft, a published copy, a revision and the published versions. The rules of a section (its fields, who may edit it, what blocks a
 * publish) are in @markaz/contracts (site-content.ts); the rules of the claims are shared with pnpm check:claims (claim-rules.ts).
 *
 * Every write follows the banner's pattern: compare-and-set on the revision the editor loaded (a clash is 409), ONE write, then the audit entry; when the audit
 * entry cannot be written the write is put back and the call fails. A publish also writes the version row first and removes it again on any failure.
 */

const contracts = unwrapCjs(contractsNs) as typeof contractsNs;
const revalidate = unwrapCjs(revalidateNs) as typeof revalidateNs;
const preview = unwrapCjs(previewNs) as typeof previewNs;
const themes = unwrapCjs(themesNs) as typeof themesNs;

type Doc = Record<string, unknown>;
export type SectionKey = contractsNs.SiteSectionKey;

export const SITE_CONFLICT_MESSAGE = 'This section was changed by someone else. Reload it and try again.';
export const SITE_NOT_RECORDED = 'The change could not be recorded and was not applied';
export const SITE_NOT_UNDONE = 'The change could not be recorded, and it could not be put back. Check the section before doing anything else.';
export const SITE_UNKNOWN_SECTION = 'There is no such section';
export const SITE_NOTHING_TO_PUBLISH = 'There is nothing to publish: save a draft first.';
export const SITE_NOTHING_TO_UNPUBLISH = 'This section is not published.';
export const SITE_NO_SUCH_VERSION = 'That version does not exist (or is older than the versions kept).';

/** Test seams: the audit write, the storefront's cache purge and the image upload. */
export const siteSteps = {
  audit: writeAuditLog,
  revalidate: revalidateStorefront,
  upload: uploadSiteImage,
};

export const isKey = (value: unknown): value is SectionKey => contracts.isSiteSectionKey(value);

/** The admin's name (or email) for "last changed by"; null when it cannot be read. Never throws. */
async function namesOf(ids: Array<string | null>): Promise<Map<string, string>> {
  const wanted = [...new Set(ids.filter((id): id is string => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)))];
  const names = new Map<string, string>();
  if (wanted.length === 0) return names;
  try {
    const rows = (await User.find({ _id: { $in: wanted } } as never)
      .select('name email')
      .lean()) as unknown as Array<{ _id?: unknown; name?: unknown; email?: unknown }>;
    for (const row of rows) {
      const label = typeof row.name === 'string' && row.name !== '' ? row.name : typeof row.email === 'string' ? row.email : null;
      if (label !== null && row._id !== undefined) names.set(String(row._id), label);
    }
  } catch {
    /* names are a nicety: the list still answers */
  }
  return names;
}

const iso = (value: unknown): string | null => (value instanceof Date ? value.toISOString() : typeof value === 'string' ? value : null);
const idOf = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);
const isObject = (value: unknown): value is Doc => typeof value === 'object' && value !== null && !Array.isArray(value);

export interface SectionRow {
  key: SectionKey;
  draft: Doc | null;
  published: Doc | null;
  revision: number;
  publishedVersion: number;
  updatedBy: string | null;
  updatedAt: string | null;
  publishedBy: string | null;
  publishedAt: string | null;
}

/** A stored document read safely: any shape, never throws. A key that is not a section is not a row. */
export function toRow(raw: unknown): SectionRow | null {
  if (!isObject(raw) || !isKey(raw.key)) return null;
  const count = (value: unknown): number => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0);
  return {
    key: raw.key,
    draft: isObject(raw.draft) ? raw.draft : null,
    published: isObject(raw.published) ? raw.published : null,
    revision: count(raw.revision),
    publishedVersion: count(raw.publishedVersion),
    updatedBy: idOf(raw.updatedBy),
    updatedAt: iso(raw.updatedAt),
    publishedBy: idOf(raw.publishedBy),
    publishedAt: iso(raw.publishedAt),
  };
}

const emptyRow = (key: SectionKey): SectionRow => ({ key, draft: null, published: null, revision: 0, publishedVersion: 0, updatedBy: null, updatedAt: null, publishedBy: null, publishedAt: null });

export async function findRow(key: SectionKey): Promise<SectionRow> {
  const found = (await SiteContent.findOne({ key } as never).lean()) as unknown;
  return toRow(found) ?? emptyRow(key);
}

export interface Who {
  userId: string;
  adminLevel: string;
}

export const mayWrite = (admin: Who, key: SectionKey): boolean => contracts.canWriteSection(admin.adminLevel, adminCapabilities(admin.adminLevel), key);
export const mayPublish = (admin: Who, key: SectionKey): boolean => adminCan(admin.adminLevel, contracts.publishCapabilityFor(key));

export function summarize(row: SectionRow, admin: Who, names: Map<string, string>): contractsNs.SiteSectionSummary {
  const meta = contracts.SITE_SECTION_META[row.key];
  return {
    key: row.key,
    label: meta.label,
    description: meta.description,
    group: meta.group,
    state: contracts.sectionState(row.draft, row.published),
    revision: row.revision,
    publishedVersion: row.publishedVersion,
    updatedAt: row.updatedAt,
    updatedBy: row.updatedBy === null ? null : (names.get(row.updatedBy) ?? null),
    publishedAt: row.publishedAt,
    publishedBy: row.publishedBy === null ? null : (names.get(row.publishedBy) ?? null),
    canWrite: mayWrite(admin, row.key),
    canPublish: mayPublish(admin, row.key),
  };
}

/** The list page: every section, in the contract's order, whether or not it has a document yet. */
export async function listSummaries(admin: Who): Promise<contractsNs.SiteSectionSummary[]> {
  const found = (await SiteContent.find({ key: { $in: [...contracts.SITE_SECTION_KEYS] } } as never).lean()) as unknown as unknown[];
  const rows = new Map<string, SectionRow>();
  for (const raw of found) {
    const row = toRow(raw);
    if (row !== null) rows.set(row.key, row);
  }
  const names = await namesOf([...rows.values()].flatMap((row) => [row.updatedBy, row.publishedBy]));
  return contracts.SITE_SECTION_KEYS.map((key) => summarize(rows.get(key) ?? emptyRow(key), admin, names));
}

/** The themes a seller can choose (the gallery, minus those that are not finished): the themes section may only list these. */
export function themeChoices(): Array<{ slug: string; label: string }> {
  return themes
    .listGalleryThemes()
    .filter((entry) => entry.status !== 'coming_soon')
    .map((entry) => ({ slug: entry.slug, label: entry.label }));
}

/** Where a picture may come from: Cloudinary's delivery host, plus any host the operator named. */
export function imageHosts(): string[] {
  const extra = (process.env.SITE_CONTENT_IMAGE_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter((host) => /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host));
  return [...new Set(['res.cloudinary.com', ...extra])];
}

export const publishOptions = (): contractsNs.PublishOptions => ({ imageHosts: imageHosts(), themeSlugs: themeChoices().map((choice) => choice.slug) });

export interface VersionRow {
  version: number;
  publishedAt: string | null;
  publishedBy: string | null;
  restoredFrom: number | null;
}

export async function listVersions(key: SectionKey): Promise<VersionRow[]> {
  const rows = (await SiteContentVersion.find({ key } as never)
    .select('version publishedAt publishedBy restoredFrom')
    .sort({ version: -1 })
    .limit(200)
    .lean()) as unknown as Array<Doc>;
  const names = await namesOf(rows.map((row) => idOf(row.publishedBy)));
  return rows.map((row) => ({
    version: typeof row.version === 'number' ? row.version : 0,
    publishedAt: iso(row.publishedAt),
    publishedBy: idOf(row.publishedBy) === null ? null : (names.get(String(row.publishedBy)) ?? null),
    restoredFrom: typeof row.restoredFrom === 'number' ? row.restoredFrom : null,
  }));
}

/** The editor's page for one section: where it stands, what the editor should show, what is live, the versions, and what this admin may do. */
export async function sectionView(key: SectionKey, row: SectionRow, admin: Who): Promise<Doc> {
  const names = await namesOf([row.updatedBy, row.publishedBy]);
  const summary = summarize(row, admin, names);
  const parsed = contracts.parseSiteContent(key, row.draft ?? row.published ?? {});
  const defaults = contracts.parseSiteContent(key, {});
  const blocking = row.draft === null ? [] : contracts.publishIssues(key, row.draft, publishOptions());
  return {
    ...summary,
    legal: contracts.SITE_SECTION_META[key].legal,
    previewPath: contracts.SITE_SECTION_META[key].previewPath,
    // What the editor opens with: the draft, else the published copy, else an empty section (every field at its default).
    content: parsed.ok ? parsed.content : defaults.ok ? defaults.content : {},
    hasDraft: row.draft !== null,
    published: row.published,
    // What publishing would be blocked by right now, so the editor can say so before the click.
    publishIssues: blocking,
    versions: await listVersions(key),
    imageHosts: imageHosts(),
    themeChoices: key === 'themes' ? themeChoices() : [],
    legalPaths: contracts.LEGAL_PATH,
  };
}

// ------------------------------------------------------------------------------------------------------------------------------ writes

/** The top-level fields whose content differs: what an audit entry says changed, without copying the text into the audit log. */
export function changedFields(before: Doc | null, after: Doc | null): string[] {
  const names = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...names].filter((name) => !contracts.sameContent(before?.[name], after?.[name])).sort();
}

const fingerprint = (content: Doc | null): string | null => (content === null ? null : createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 16));

export function conflict(): AdminHttpError {
  return new AdminHttpError(409, SITE_CONFLICT_MESSAGE, 'REVISION_CONFLICT');
}

/** Puts a section's fields back after the audit entry failed. True when the document was restored. */
async function putBack(key: SectionKey, appliedRevision: number, previous: SectionRow): Promise<boolean> {
  try {
    const result = await SiteContent.updateOne({ key, revision: appliedRevision } as never, {
      $set: {
        draft: previous.draft,
        published: previous.published,
        revision: previous.revision,
        publishedVersion: previous.publishedVersion,
        updatedBy: previous.updatedBy,
        publishedBy: previous.publishedBy,
        publishedAt: previous.publishedAt === null ? null : new Date(previous.publishedAt),
      },
    } as never);
    return result.matchedCount === 1;
  } catch {
    return false;
  }
}

async function audited(
  action: string,
  key: SectionKey,
  admin: Who,
  details: Doc,
  undo: () => Promise<boolean>,
): Promise<void> {
  try {
    await siteSteps.audit(action, 'siteContent', key, admin.userId, details);
  } catch (err) {
    const reverted = await undo();
    console.error('site content write rolled back:', err instanceof Error ? err.message : 'unknown error');
    throw new AdminHttpError(500, reverted ? SITE_NOT_RECORDED : SITE_NOT_UNDONE);
  }
}

/** Is this the unique-index clash of two first writes of the same section? */
const isDuplicateKey = (err: unknown): boolean => typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 11000;

/**
 * Saves the draft of a section. The write applies only while the stored revision is the one the editor loaded (a section that has no document matches revision 0
 * and is created). A save of what is already the draft writes nothing.
 */
export async function saveDraft(key: SectionKey, revision: number, content: Doc, admin: Who): Promise<SectionRow> {
  const before = await findRow(key);
  if (revision !== before.revision) throw conflict();
  if (before.draft !== null && contracts.sameContent(before.draft, content)) return before;

  let applied: SectionRow | null;
  try {
    applied = toRow(
      await SiteContent.findOneAndUpdate(
        { key, revision } as never,
        { $set: { draft: content, updatedBy: admin.userId }, $inc: { revision: 1 } } as never,
        { new: true, upsert: revision === 0 } as never,
      ).lean(),
    );
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict();
    throw err;
  }
  if (applied === null) throw conflict();

  await audited('site_content.save_draft', key, admin, { key, revision: applied.revision, changed: changedFields(before.draft ?? before.published, content), fingerprint: fingerprint(content) }, () =>
    putBack(key, applied!.revision, before),
  );
  return applied;
}

/**
 * Restores a published version as the DRAFT (the live copy does not change; the admin looks at it and publishes it when they choose).
 */
export async function restoreAsDraft(key: SectionKey, revision: number, version: number, admin: Who): Promise<SectionRow> {
  const before = await findRow(key);
  if (revision !== before.revision) throw conflict();
  const stored = (await SiteContentVersion.findOne({ key, version } as never).lean()) as unknown as Doc | null;
  if (stored === null || !isObject(stored.content)) throw new AdminHttpError(404, SITE_NO_SUCH_VERSION);
  const parsed = contracts.parseSiteContent(key, stored.content);
  const content = parsed.ok ? parsed.content : (stored.content as Doc);

  let applied: SectionRow | null;
  try {
    applied = toRow(
      await SiteContent.findOneAndUpdate(
        { key, revision } as never,
        { $set: { draft: content, updatedBy: admin.userId }, $inc: { revision: 1 } } as never,
        { new: true, upsert: revision === 0 } as never,
      ).lean(),
    );
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict();
    throw err;
  }
  if (applied === null) throw conflict();

  await audited('site_content.restore_draft', key, admin, { key, revision: applied.revision, fromVersion: version, fingerprint: fingerprint(content) }, () => putBack(key, applied!.revision, before));
  return applied;
}

export interface PublishResult {
  row: SectionRow;
  changed: boolean;
  revalidated: boolean;
}

export class PublishBlocked extends Error {
  readonly issues: contractsNs.SiteContentIssue[];
  constructor(issues: contractsNs.SiteContentIssue[]) {
    super('Publish blocked');
    this.issues = issues;
  }
}

/**
 * Puts the draft live. It is refused with the list of problems (PublishBlocked: banned claims, missing English text, a testimonial without consent, a picture
 * without alt text, an empty legal document) while any is left. The version row is written first (its unique {key, version} also stops two publishes of the same
 * number), then the section is moved with one compare-and-set; any later failure removes the row and puts the section back. The old versions beyond the last
 * HISTORY_LIMIT are pruned (never a legal document's). The storefront is told to drop the section's cache, and the answer says whether that worked.
 */
export async function publishSection(key: SectionKey, revision: number, admin: Who): Promise<PublishResult> {
  const before = await findRow(key);
  if (revision !== before.revision) throw conflict();
  if (before.draft === null) throw new AdminHttpError(422, SITE_NOTHING_TO_PUBLISH, 'NOTHING_TO_PUBLISH');
  if (before.published !== null && contracts.sameContent(before.draft, before.published)) return { row: before, changed: false, revalidated: true };

  const parsed = contracts.parseSiteContent(key, before.draft);
  const issues = parsed.ok ? contracts.publishIssues(key, parsed.content, publishOptions()) : parsed.issues;
  if (issues.length > 0) throw new PublishBlocked(issues);
  const content = (parsed.ok ? parsed.content : before.draft) as Doc;

  const now = new Date();
  const version = before.publishedVersion + 1;
  try {
    await SiteContentVersion.create({ key, version, content, publishedBy: admin.userId, publishedAt: now, restoredFrom: null });
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict();
    throw err;
  }
  const dropVersion = async (): Promise<void> => {
    await SiteContentVersion.deleteOne({ key, version } as never).catch(() => undefined);
  };

  let applied: SectionRow | null;
  try {
    applied = toRow(
      await SiteContent.findOneAndUpdate(
        { key, revision } as never,
        { $set: { published: content, draft: content, publishedVersion: version, publishedBy: admin.userId, publishedAt: now }, $inc: { revision: 1 } } as never,
        { new: true } as never,
      ).lean(),
    );
  } catch (err) {
    await dropVersion();
    throw err;
  }
  if (applied === null) {
    await dropVersion();
    throw conflict();
  }

  await audited('site_content.publish', key, admin, { key, version, revision: applied.revision, changed: changedFields(before.published, content), fingerprint: fingerprint(content), first: before.published === null }, async () => {
    const restored = await putBack(key, applied!.revision, before);
    await dropVersion();
    return restored;
  });

  await pruneVersions(key, version);
  const revalidated = await siteSteps.revalidate([contracts.siteContentTag(key)]);
  return { row: applied, changed: true, revalidated };
}

/** Takes a section off the site (it hides itself there). Its versions stay, and its content stays as the draft, so it can be published again. */
export async function unpublishSection(key: SectionKey, revision: number, admin: Who): Promise<PublishResult> {
  const before = await findRow(key);
  if (revision !== before.revision) throw conflict();
  if (before.published === null) throw new AdminHttpError(422, SITE_NOTHING_TO_UNPUBLISH, 'NOT_PUBLISHED');

  const applied = toRow(
    await SiteContent.findOneAndUpdate(
      { key, revision } as never,
      { $set: { published: null, draft: before.draft ?? before.published, publishedAt: null, publishedBy: null }, $inc: { revision: 1 } } as never,
      { new: true } as never,
    ).lean(),
  );
  if (applied === null) throw conflict();

  await audited('site_content.unpublish', key, admin, { key, revision: applied.revision, version: before.publishedVersion }, () => putBack(key, applied.revision, before));
  const revalidated = await siteSteps.revalidate([contracts.siteContentTag(key)]);
  return { row: applied, changed: true, revalidated };
}

/** Keeps the last HISTORY_LIMIT versions of an ordinary section. A legal document keeps every version it ever published. Never throws. */
async function pruneVersions(key: SectionKey, latest: number): Promise<void> {
  if (contracts.isLegalSectionKey(key)) return;
  try {
    await SiteContentVersion.deleteMany({ key, version: { $lte: latest - contracts.HISTORY_LIMIT } } as never);
  } catch (err) {
    console.error('site content versions were not pruned:', err instanceof Error ? err.message : 'unknown error');
  }
}

// ------------------------------------------------------------------------------------------------------------------------------ the storefront

const REVALIDATE_TIMEOUT_MS = 3000;

/**
 * Tells the marketing site to drop the cache of these tags (its authenticated revalidate endpoint: the shared secret travels in a header and is never logged).
 * True when the storefront accepted it. False (and logged) when it is not configured, unreachable or refused: the publish itself stands, and the site picks it up
 * within its 60 second safety net.
 */
export async function revalidateStorefront(tags: string[]): Promise<boolean> {
  const built = revalidate.buildRevalidateRequest({ storefrontUrl: process.env.STOREFRONT_URL ?? '', secret: process.env.REVALIDATE_SECRET ?? '', tags: [contracts.SITE_CONTENT_TAG, ...tags] });
  if (!built.ok) {
    console.error('site content: storefront revalidation not sent:', built.reason);
    return false;
  }
  try {
    const response = await fetch(built.request.url, { ...built.request.init, signal: AbortSignal.timeout(REVALIDATE_TIMEOUT_MS) });
    if (!response.ok) console.error('site content: storefront revalidation refused:', response.status);
    return response.ok;
  } catch (err) {
    console.error('site content: storefront revalidation failed:', err instanceof Error ? err.message : 'unknown error');
    return false;
  }
}

/** The Preview link of a section, or null when preview is not configured (no secret or no storefront address). */
export function previewLink(key: SectionKey, now: number = Date.now()): { url: string; expiresInSeconds: number } | null {
  const token = preview.mintSitePreviewToken(process.env.SITE_CONTENT_PREVIEW_SECRET, now);
  const base = process.env.STOREFRONT_URL ?? '';
  if (token === null || base === '') return null;
  let origin: URL;
  try {
    origin = new URL(base);
  } catch {
    return null;
  }
  if (origin.protocol !== 'https:' && origin.protocol !== 'http:') return null;
  const path = contracts.SITE_SECTION_META[key].previewPath;
  const url = new URL(origin.origin + origin.pathname.replace(/\/+$/, '') + '/site-preview' + (path === '/' ? '' : path));
  url.searchParams.set(preview.SITE_PREVIEW_QUERY_PARAM, token);
  return { url: url.toString(), expiresInSeconds: preview.SITE_PREVIEW_TTL_SECONDS };
}

// ------------------------------------------------------------------------------------------------------------------------------ pictures

export const SITE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export const SITE_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export interface UploadedSiteImage {
  url: string;
  publicId: string;
  width: number | null;
  height: number | null;
  bytes: number;
}

const cloudinarySignature = (params: Record<string, string>, secret: string): string =>
  createHash('sha1')
    .update(
      Object.keys(params)
        .sort()
        .map((name) => name + '=' + params[name])
        .join('&') + secret,
    )
    .digest('hex');

/**
 * One signed upload of a picture to the configured Cloudinary account, in the same way the seller backend uploads a store's media (same signing, same kinds of
 * file, 10 MB). The pictures go to the folder "<CLOUDINARY_FOLDER>/site". Without the three CLOUDINARY_* settings it is 503 and nothing is sent.
 */
export async function uploadSiteImage(file: Blob): Promise<UploadedSiteImage> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !apiKey || !secret) throw new AdminHttpError(503, 'Image storage is not configured');
  const folder = (process.env.CLOUDINARY_FOLDER || 'markaz') + '/site';
  const timestamp = String(Math.floor(Date.now() / 1000));
  const form = new FormData();
  form.append('file', file, 'upload');
  form.append('api_key', apiKey);
  form.append('folder', folder);
  form.append('timestamp', timestamp);
  form.append('signature', cloudinarySignature({ folder, timestamp }, secret));
  const response = await fetch('https://api.cloudinary.com/v1_1/' + cloud + '/image/upload', { method: 'POST', body: form });
  if (!response.ok) throw new AdminHttpError(502, 'The picture was refused by the image store');
  const answer = (await response.json()) as { secure_url?: string; public_id?: string; width?: number; height?: number; bytes?: number };
  if (!answer.secure_url || !answer.public_id) throw new AdminHttpError(502, 'The image store returned no address');
  return { url: answer.secure_url, publicId: answer.public_id, width: answer.width ?? null, height: answer.height ?? null, bytes: answer.bytes ?? 0 };
}
