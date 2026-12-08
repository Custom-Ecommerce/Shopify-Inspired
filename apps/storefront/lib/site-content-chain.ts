/**
 * Sprint 15 phase 3: how the marketing site gets its words and pictures, and what it does when they cannot be had. Pure: no I/O of its own (every read and write is
 * passed in), no "server-only" and no "@/" imports, so a test can run it (apps/seller/backend/test/site-content-storefront.test.ts). The server wrapper is lib/site-content.ts.
 *
 * THE CHAIN. A page must never blank or error because the backend is down:
 *   1. fresh      the published content from the seller backend's public route (a Next fetch with tags per section and a 60 second TTL, so a publish is seen at once by
 *                 revalidateTag and within a minute without it).
 *   2. stale      Next's own data cache keeps the last answer and serves it while a refresh fails or is in progress (that is what a cached fetch does; it needs no code here,
 *                 and it is why step 1 below can succeed with an old answer).
 *   3. last good  the last answer that passed the contract, persisted on disk by this server after every good read, read back when step 1 gives nothing.
 *   4. seed       the verified copy bundled with the code (@markaz/contracts site-content-seed), for a server that has never had a good answer.
 * Live content that holds no section at all means "nobody has set the site up yet" (an unseeded database), not "hide everything": it goes to the seed, like an outage.
 * A section the LIVE answer leaves out is hidden on purpose (unpublished); the seed is never mixed into a live answer.
 */
import { SITE_CONTENT_TAG, SITE_SECTION_KEYS, readPublicSiteContent, siteContentTag } from "@markaz/contracts/site-content";
import type { PublicSiteContent, SiteContentOf, SiteSectionKey } from "@markaz/contracts/site-content";

export type SiteSource = "live" | "last-good" | "seed" | "preview";

/** A read of the sections, whatever they came from. */
export interface SiteView {
  readonly source: SiteSource;
  /** True for an admin's Preview: drafts, never indexed, never cached. */
  readonly preview: boolean;
  /** The published copy of a section, or null when it is hidden (nothing published, or it did not pass the contract). */
  section<K extends SiteSectionKey>(key: K): SiteContentOf<K> | null;
}

/** The tags of the content read: the whole site, and each section on its own. A publish drops the one it changed. */
export const SITE_CONTENT_FETCH_TAGS: readonly string[] = [SITE_CONTENT_TAG, ...SITE_SECTION_KEYS.map(siteContentTag)];

export const SITE_CONTENT_REVALIDATE_SECONDS = 60;

export function makeView(content: PublicSiteContent, source: SiteSource, preview = false): SiteView {
  return {
    source,
    preview,
    section<K extends SiteSectionKey>(key: K): SiteContentOf<K> | null {
      const value = content.sections[key];
      return value === undefined || value === null ? null : (value as SiteContentOf<K>);
    },
  };
}

const hasSections = (content: PublicSiteContent): boolean => Object.keys(content.sections).length > 0;

export interface ChainDeps {
  /** The public route's JSON body ({ data: { sections, publishedAt } }), or null when it cannot be had (down, slow, refused, not JSON). Never throws. */
  fetchLive(): Promise<unknown | null>;
  /** The persisted last good body, or null. Never throws. */
  readLastGood(): Promise<unknown | null>;
  /** Persists a body that passed the contract. Best effort; never throws. */
  writeLastGood(content: PublicSiteContent): Promise<void>;
  /** The bundled verified copy. */
  seed(): PublicSiteContent;
  /** Told when the chain falls below "live", so an outage is visible in the logs. */
  report?(source: SiteSource, reason: string): void;
}

/** The body of the public route is { data: {...} }; a bare { sections } is accepted too. */
export function unwrapBody(raw: unknown): unknown {
  return typeof raw === "object" && raw !== null && "data" in raw ? (raw as { data: unknown }).data : raw;
}

/** Runs the chain. Always answers; a failure of any step is a step down, never an error. */
export async function resolveSiteContent(deps: ChainDeps): Promise<SiteView> {
  const guard = async <T>(run: () => Promise<T>): Promise<T | null> => {
    try {
      return await run();
    } catch {
      return null;
    }
  };

  const live = await guard(() => deps.fetchLive());
  if (live !== null) {
    const content = readPublicSiteContent(unwrapBody(live));
    if (hasSections(content)) {
      await guard(() => deps.writeLastGood(content));
      return makeView(content, "live");
    }
    deps.report?.("seed", "the site content has no published section yet (is the database seeded?)");
    return makeView(deps.seed(), "seed");
  }

  const kept = await guard(() => deps.readLastGood());
  if (kept !== null) {
    const content = readPublicSiteContent(unwrapBody(kept));
    if (hasSections(content)) {
      deps.report?.("last-good", "the content service did not answer");
      return makeView(content, "last-good");
    }
  }
  deps.report?.("seed", "the content service did not answer and there is no saved copy");
  return makeView(deps.seed(), "seed");
}
