import { createHash } from 'node:crypto';
import * as contractsNs from '@markaz/contracts';
import { unwrapCjs } from '@/lib/cjs';
import { SiteContent } from '@/lib/services';

/**
 * Sprint 15 phase 3: the marketing site's content as the public reads it. The published copy of every section that has one, nothing else: no draft, no revision,
 * no editor, no history. Each section is read through its own contract schema (@markaz/contracts site-content.ts), so a stored document that is not valid (an old
 * shape, a hand-edited row) is left out, so the marketing site hides that section instead of showing something broken.
 */

const contracts = unwrapCjs(contractsNs) as typeof contractsNs;

/** The database gives up after this long: the marketing site keeps its last good copy meanwhile. */
const READ_MAX_MS = 3000;

type Row = { key?: unknown; published?: unknown; draft?: unknown; publishedAt?: unknown };

const iso = (value: unknown): string | null => (value instanceof Date ? value.toISOString() : typeof value === 'string' ? value : null);

/** Published sections only (the public route). The projection never reads the draft. */
export async function readPublishedSiteContent(): Promise<contractsNs.PublicSiteContent> {
  const rows = (await SiteContent.find({ key: { $in: [...contracts.SITE_SECTION_KEYS] }, published: { $ne: null } } as never)
    .select('key published publishedAt')
    .maxTimeMS(READ_MAX_MS)
    .lean()) as unknown as Row[];
  const sections: Record<string, unknown> = {};
  const publishedAt: Record<string, string | null> = {};
  for (const row of rows) {
    if (typeof row.key !== 'string' || row.published === null || row.published === undefined) continue;
    sections[row.key] = row.published;
    publishedAt[row.key] = iso(row.publishedAt);
  }
  return contracts.readPublicSiteContent({ sections, publishedAt });
}

/** What an admin previews: each section's DRAFT where it has one, its published copy otherwise. Only the preview route calls this, after the token is checked. */
export async function readPreviewSiteContent(): Promise<contractsNs.PublicSiteContent> {
  const rows = (await SiteContent.find({ key: { $in: [...contracts.SITE_SECTION_KEYS] } } as never)
    .select('key published draft publishedAt')
    .maxTimeMS(READ_MAX_MS)
    .lean()) as unknown as Row[];
  const sections: Record<string, unknown> = {};
  const publishedAt: Record<string, string | null> = {};
  for (const row of rows) {
    if (typeof row.key !== 'string') continue;
    const shown = row.draft ?? row.published;
    if (shown === null || shown === undefined) continue;
    sections[row.key] = shown;
    publishedAt[row.key] = iso(row.publishedAt);
  }
  return contracts.readPublicSiteContent({ sections, publishedAt });
}

/** The response body text and a weak ETag over it, so a repeat request with If-None-Match is answered 304. */
export function siteContentBody(content: contractsNs.PublicSiteContent): { body: string; etag: string } {
  const body = JSON.stringify({ data: content });
  return { body, etag: 'W/"' + createHash('sha256').update(body).digest('hex').slice(0, 24) + '"' };
}

/** Whether an If-None-Match header names this ETag (a list, or *, is understood). */
export function etagMatches(header: string | null, etag: string): boolean {
  if (header === null) return false;
  if (header.trim() === '*') return true;
  const strip = (value: string): string => value.trim().replace(/^W\//, '');
  return header.split(',').some((candidate) => strip(candidate) === strip(etag));
}
