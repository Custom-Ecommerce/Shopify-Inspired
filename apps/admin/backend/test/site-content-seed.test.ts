import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error plain .mjs script module without types; tests are not type-checked (tsconfig excludes test)
import * as runNs from '../../../../scripts/lib/site-content-seed-run.mjs';
import { buildSeedSections } from '../../../../packages/contracts/src/site-content-seed';
import { SITE_SECTION_KEYS, parseSiteContent, publishIssues } from '../../../../packages/contracts/src/site-content';

// Sprint 15 phase 3: the seed script's logic with an in-memory database: dry run first, never overwrites edited content, and seeding twice changes nothing.

const { runSeed, planSeed, whyNotSeeded } = ((runNs as { default?: unknown }).default ?? runNs) as {
  runSeed: (input: { apply: boolean; deps: any }) => Promise<{ plan: { create: string[]; fill: string[]; skip: Array<{ key: string; reason: string }> }; written: string[]; skipped: Array<{ key: string; reason: string }>; failed: Array<{ key: string; reason: string }>; refused: boolean }>;
  planSeed: (existing: Record<string, unknown>, sections: Record<string, unknown>) => { create: string[]; fill: string[]; skip: Array<{ key: string; reason: string }> };
  whyNotSeeded: (existing: unknown) => string | null;
};

const THEMES = ['stiletto', 'milli', 'rang', 'noor'];
const sections = buildSeedSections({ themeSlugs: THEMES }) as Record<string, unknown>;
const SEEDED = Object.keys(sections);

interface Store {
  docs: Array<Record<string, any>>;
  versions: Array<Record<string, any>>;
  audits: Array<[string, unknown]>;
  writes: number;
  auditFails: boolean;
}

function makeDeps(store: Store, overrides: Record<string, unknown> = {}) {
  return {
    sections,
    now: () => new Date('2026-12-06T09:00:00Z'),
    validate: (key: string, content: unknown) => {
      const parsed = parseSiteContent(key as never, content);
      if (!parsed.ok) return parsed.issues.map((issue) => issue.path);
      return publishIssues(key as never, parsed.content, { imageHosts: ['res.cloudinary.com'], themeSlugs: THEMES }).map((issue) => issue.path);
    },
    load: async (keys: string[]) => Object.fromEntries(keys.map((key) => [key, store.docs.find((doc) => doc.key === key) ?? null])),
    createVersion: async (doc: Record<string, any>) => {
      if (store.versions.some((row) => row.key === doc.key && row.version === doc.version)) throw Object.assign(new Error('dup'), { code: 11000 });
      store.writes += 1;
      store.versions.push(doc);
    },
    deleteVersion: async (key: string, version: number) => {
      store.versions = store.versions.filter((row) => !(row.key === key && row.version === version));
    },
    createSection: async (doc: Record<string, any>) => {
      if (store.docs.some((row) => row.key === doc.key)) throw Object.assign(new Error('dup'), { code: 11000 });
      store.writes += 1;
      store.docs.push({ ...doc });
    },
    fillSection: async (key: string, fields: Record<string, any>) => {
      const doc = store.docs.find((row) => row.key === key && row.revision === 0 && row.draft === null && row.published === null);
      if (!doc) return false;
      store.writes += 1;
      Object.assign(doc, fields);
      return true;
    },
    undoSection: async (key: string, wasCreated: boolean) => {
      if (wasCreated) store.docs = store.docs.filter((row) => row.key !== key);
      else Object.assign(store.docs.find((row) => row.key === key)!, { draft: null, published: null, revision: 0, publishedVersion: 0 });
    },
    audit: async (key: string, details: unknown) => {
      if (store.auditFails) throw new Error('audit down');
      store.audits.push([key, details]);
    },
    ...overrides,
  };
}

const fresh = (): Store => ({ docs: [], versions: [], audits: [], writes: 0, auditFails: false });

test('the seed covers the verified sections only: no testimonials, integrations or legal documents', () => {
  assert.deepEqual(SEEDED.sort(), ['about', 'faq', 'features', 'footer', 'hero', 'highlights', 'settings', 'steps', 'support', 'themes']);
  for (const key of ['testimonials', 'integrations', 'legal-privacy', 'legal-terms', 'legal-refunds', 'legal-cookies']) assert.ok(!SEEDED.includes(key), key);
  assert.ok(SEEDED.every((key) => (SITE_SECTION_KEYS as readonly string[]).includes(key)));
});

test('DRY RUN: reads, says what it would create, and writes nothing at all', async () => {
  const store = fresh();
  const result = await runSeed({ apply: false, deps: makeDeps(store) });
  assert.deepEqual(result.plan.create.sort(), SEEDED.sort());
  assert.equal(result.written.length, 0);
  assert.equal(store.writes, 0);
  assert.equal(store.docs.length, 0);
  assert.equal(store.versions.length, 0);
  assert.equal(store.audits.length, 0);
});

test('APPLY: every section is made, published as version 1 with no editor, with its version row and one audit entry', async () => {
  const store = fresh();
  const result = await runSeed({ apply: true, deps: makeDeps(store) });
  assert.deepEqual(result.written.sort(), SEEDED.sort());
  assert.equal(result.failed.length, 0);
  assert.equal(store.docs.length, SEEDED.length);
  for (const doc of store.docs) {
    assert.equal(doc.revision, 1);
    assert.equal(doc.publishedVersion, 1);
    assert.equal(doc.updatedBy, null);
    assert.deepEqual(doc.published, sections[doc.key]);
    assert.deepEqual(doc.draft, sections[doc.key]);
  }
  assert.equal(store.versions.length, SEEDED.length);
  assert.equal(store.audits.length, SEEDED.length);
  assert.ok(store.audits.every(([, details]) => (details as any).source === 'seed'));
});

test('IDEMPOTENT: seeding twice changes nothing the second time', async () => {
  const store = fresh();
  await runSeed({ apply: true, deps: makeDeps(store) });
  const snapshot = JSON.stringify(store.docs) + JSON.stringify(store.versions);
  const writes = store.writes;
  const second = await runSeed({ apply: true, deps: makeDeps(store) });
  assert.equal(second.written.length, 0);
  assert.equal(second.plan.create.length, 0);
  assert.equal(second.skipped.length, SEEDED.length);
  assert.equal(store.writes, writes, 'no write at all');
  assert.equal(JSON.stringify(store.docs) + JSON.stringify(store.versions), snapshot);
  assert.equal(store.audits.length, SEEDED.length, 'no second audit entry');
});

test('NEVER OVERWRITES: a section an admin has edited (a draft, a published copy, or a revision above 0) is left exactly as it is', async () => {
  const store = fresh();
  const edited = { title: { en: 'My own title', ur: '' } };
  store.docs = [
    { key: 'hero', draft: edited, published: null, revision: 2, publishedVersion: 0 },
    { key: 'faq', draft: null, published: edited, revision: 1, publishedVersion: 1 },
    { key: 'about', draft: null, published: null, revision: 3, publishedVersion: 1 },
  ];
  const before = JSON.stringify(store.docs);
  const result = await runSeed({ apply: true, deps: makeDeps(store) });
  assert.equal(JSON.stringify(store.docs.slice(0, 3)), before);
  assert.deepEqual(result.skipped.map((entry) => entry.key).sort(), ['about', 'faq', 'hero']);
  assert.deepEqual(result.written.sort(), SEEDED.filter((key) => !['about', 'faq', 'hero'].includes(key)).sort());
});

test('an empty document (a write that was put back, revision 0) is completed, not skipped', async () => {
  const store = fresh();
  store.docs = [{ key: 'hero', draft: null, published: null, revision: 0, publishedVersion: 0 }];
  const result = await runSeed({ apply: true, deps: makeDeps(store) });
  assert.ok(result.written.includes('hero'));
  assert.equal(store.docs.filter((doc) => doc.key === 'hero').length, 1);
  assert.equal(store.docs.find((doc) => doc.key === 'hero')!.revision, 1);
});

test('a section made by someone else while the seed runs is left alone, and nothing of it is removed', async () => {
  const store = fresh();
  const deps = makeDeps(store, {
    createSection: async (doc: Record<string, any>) => {
      if (doc.key === 'about') throw Object.assign(new Error('dup'), { code: 11000 });
      store.docs.push({ ...doc });
    },
  });
  const result = await runSeed({ apply: true, deps });
  assert.ok(result.skipped.some((entry) => entry.key === 'about' && /someone else/.test(entry.reason)));
  assert.ok(!store.versions.some((row) => row.key === 'about'), 'its version row was removed again');
  assert.ok(result.written.includes('hero'));
});

test('AUDIT ROLLBACK: a section whose audit entry cannot be written is not seeded (no section, no version)', async () => {
  const store = fresh();
  store.auditFails = true;
  const result = await runSeed({ apply: true, deps: makeDeps(store) });
  assert.equal(result.written.length, 0);
  assert.equal(result.failed.length, SEEDED.length);
  assert.equal(store.docs.length, 0);
  assert.equal(store.versions.length, 0);
});

test('a seed that does not pass the publish rules writes nothing at all', async () => {
  const store = fresh();
  const bad = { ...sections, about: { ...(sections.about as object), lead: { en: 'Pay with JazzCash', ur: '' } } };
  const result = await runSeed({
    apply: true,
    deps: makeDeps(store, {
      sections: bad,
      validate: (key: string, content: unknown) => {
        const parsed = parseSiteContent(key as never, content);
        return parsed.ok ? publishIssues(key as never, parsed.content, { imageHosts: [], themeSlugs: THEMES }).map((issue) => issue.path) : ['shape'];
      },
    }),
  });
  assert.equal(result.refused, true);
  assert.equal(store.writes, 0);
  assert.ok(result.failed.some((entry) => entry.key === 'about' && entry.reason === 'lead.en'));
});

test('planSeed and whyNotSeeded: the rule in one place', () => {
  assert.equal(whyNotSeeded(null), null);
  assert.equal(whyNotSeeded({ draft: null, published: null, revision: 0 }), null);
  assert.match(whyNotSeeded({ draft: {}, published: null, revision: 0 }) ?? '', /draft/);
  assert.match(whyNotSeeded({ draft: null, published: {}, revision: 0 }) ?? '', /published/);
  assert.match(whyNotSeeded({ draft: null, published: null, revision: 4 }) ?? '', /edited/);
  const plan = planSeed({ hero: { draft: null, published: null, revision: 0 }, faq: { draft: {}, published: null, revision: 1 } }, { hero: {}, faq: {}, about: {} });
  assert.deepEqual(plan.create, ['about']);
  assert.deepEqual(plan.fill, ['hero']);
  assert.deepEqual(plan.skip.map((entry) => entry.key), ['faq']);
});
