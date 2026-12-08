import { afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { SiteContent, SiteContentVersion, User, signSession } from '@/lib/workspace';
import { ADMIN_AUDIENCE } from '@/lib/admin-auth';
import { siteSteps } from '@/lib/admin-site-content';
import { buildSeedSections } from '../../../../packages/contracts/src/site-content-seed';

// Sprint 15 phase 3: the Site content routes (list, editor page, save draft, publish, unpublish, restore, preview link, picture upload). The models, the audit
// write, the storefront purge and the image store are stubbed; no database, no network.

const SECRET = 'x'.repeat(40);
const ADMIN = '65a000000000000000000001';
const SectionModel = SiteContent as any;
const VersionModel = SiteContentVersion as any;
const UserModel = User as any;
const seed = buildSeedSections({ themeSlugs: ['stiletto', 'milli', 'rang', 'noor'] }) as Record<string, any>;
const t = (en: string) => ({ en, ur: '' });

type Route = Record<string, (request: Request, context?: any) => Promise<Response>>;
let list: Route;
let section: Route;
let publish: Route;
let unpublish: Route;
let restore: Route;
let previewRoute: Route;
let media: Route;
let sections: Array<Record<string, any>>;
let versions: Array<Record<string, any>>;
let level: string | undefined;
let audits: any[];
let auditFails: boolean;
let purges: string[][];
let purgeOk: boolean;
let uploads: number;
let restoreModels: () => void = () => {};

before(async () => {
  process.env.ADMIN_AUTH_SECRET = SECRET;
  process.env.MONGODB_URI = 'mongodb://stub.invalid/admin';
  list = await import('../src/app/api/admin/site-content/route');
  section = await import('../src/app/api/admin/site-content/[key]/route');
  publish = await import('../src/app/api/admin/site-content/[key]/publish/route');
  unpublish = await import('../src/app/api/admin/site-content/[key]/unpublish/route');
  restore = await import('../src/app/api/admin/site-content/[key]/restore/route');
  previewRoute = await import('../src/app/api/admin/site-content/[key]/preview/route');
  media = await import('../src/app/api/admin/site-content/media/route');
});

const matches = (doc: Record<string, any>, filter: Record<string, any>): boolean =>
  Object.entries(filter).every(([field, want]) => {
    if (want !== null && typeof want === 'object' && '$in' in want) return want.$in.includes(doc[field]);
    if (want !== null && typeof want === 'object' && '$lte' in want) return doc[field] <= want.$lte;
    return doc[field] === want;
  });
const chain = (value: () => unknown): any => {
  const q: any = { select: () => q, sort: () => q, limit: () => q, lean: async () => value() };
  return q;
};

beforeEach(() => {
  sections = [];
  versions = [];
  level = 'owner';
  audits = [];
  auditFails = false;
  purges = [];
  purgeOk = true;
  uploads = 0;
  process.env.SITE_CONTENT_PREVIEW_SECRET = 'preview-secret-for-unit-tests-only-1234';
  process.env.STOREFRONT_URL = 'http://localhost:3000';
  const saved = {
    connect: (mongoose as any).connect,
    userById: UserModel.findById,
    userFind: UserModel.find,
    one: SectionModel.findOne,
    find: SectionModel.find,
    upd: SectionModel.findOneAndUpdate,
    updOne: SectionModel.updateOne,
    vOne: VersionModel.findOne,
    vFind: VersionModel.find,
    vCreate: VersionModel.create,
    vDelete: VersionModel.deleteOne,
    vDeleteMany: VersionModel.deleteMany,
    audit: siteSteps.audit,
    revalidate: siteSteps.revalidate,
    upload: siteSteps.upload,
  };
  (mongoose as any).connect = async () => mongoose;
  UserModel.findById = () => chain(() => ({ role: 'admin', adminLevel: level, name: 'Olive', email: 'o@x.test' }));
  UserModel.find = () => chain(() => [{ _id: ADMIN, name: 'Olive', email: 'o@x.test' }]);
  SectionModel.findOne = (filter: any) => chain(() => sections.find((doc) => matches(doc, filter)) ?? null);
  SectionModel.find = (filter: any) => chain(() => sections.filter((doc) => matches(doc, filter)).map((doc) => ({ ...doc })));
  SectionModel.findOneAndUpdate = (filter: any, update: any, options: any) =>
    chain(() => {
      let doc = sections.find((row) => matches(row, filter));
      if (!doc) {
        if (!options?.upsert) return null;
        if (sections.some((row) => row.key === filter.key)) throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
        doc = { key: filter.key, draft: null, published: null, revision: filter.revision, publishedVersion: 0, updatedBy: null, publishedBy: null, publishedAt: null };
        sections.push(doc);
      }
      Object.assign(doc, update.$set ?? {});
      for (const [field, by] of Object.entries(update.$inc ?? {})) doc[field] = (doc[field] ?? 0) + (by as number);
      doc.updatedAt = new Date('2026-12-06T10:00:00.000Z');
      return { ...doc };
    });
  SectionModel.updateOne = async (filter: any, update: any) => {
    const doc = sections.find((row) => matches(row, filter));
    if (!doc) return { matchedCount: 0 };
    Object.assign(doc, update.$set);
    return { matchedCount: 1 };
  };
  VersionModel.findOne = (filter: any) => chain(() => versions.find((row) => matches(row, filter)) ?? null);
  VersionModel.find = (filter: any) => chain(() => versions.filter((row) => matches(row, filter)).sort((a, b) => b.version - a.version));
  VersionModel.create = async (doc: any) => {
    if (versions.some((row) => row.key === doc.key && row.version === doc.version)) throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    versions.push({ ...doc });
    return doc;
  };
  VersionModel.deleteOne = async (filter: any) => {
    const at = versions.findIndex((row) => matches(row, filter));
    if (at >= 0) versions.splice(at, 1);
    return { deletedCount: at >= 0 ? 1 : 0 };
  };
  VersionModel.deleteMany = async (filter: any) => {
    const keep = versions.filter((row) => !matches(row, filter));
    const gone = versions.length - keep.length;
    versions = keep;
    return { deletedCount: gone };
  };
  siteSteps.audit = (async (...args: any[]) => {
    if (auditFails) throw new Error('audit down');
    audits.push(args);
    return { id: 'a1' };
  }) as typeof siteSteps.audit;
  siteSteps.revalidate = async (tags: string[]) => {
    purges.push(tags);
    return purgeOk;
  };
  siteSteps.upload = (async () => {
    uploads += 1;
    return { url: 'https://res.cloudinary.com/demo/image/upload/site/a.png', publicId: 'markaz/site/a', width: 800, height: 600, bytes: 1234 };
  }) as typeof siteSteps.upload;
  restoreModels = () => {
    (mongoose as any).connect = saved.connect;
    UserModel.findById = saved.userById;
    UserModel.find = saved.userFind;
    Object.assign(SectionModel, { findOne: saved.one, find: saved.find, findOneAndUpdate: saved.upd, updateOne: saved.updOne });
    Object.assign(VersionModel, { findOne: saved.vOne, find: saved.vFind, create: saved.vCreate, deleteOne: saved.vDelete, deleteMany: saved.vDeleteMany });
    Object.assign(siteSteps, { audit: saved.audit, revalidate: saved.revalidate, upload: saved.upload });
  };
});

afterEach(() => restoreModels());

async function call(handler: (r: Request, c?: any) => Promise<Response>, method: string, key: string | null, body?: unknown, bearer = true, form?: FormData): Promise<Response> {
  const headers: Record<string, string> = {};
  if (bearer) headers.authorization = 'Bearer ' + (await signSession({ sub: ADMIN, role: 'admin' }, SECRET, ADMIN_AUDIENCE));
  if (body !== undefined) headers['content-type'] = 'application/json';
  const request = new Request('http://admin.test/api/admin/site-content', { method, headers, body: form ?? (body === undefined ? undefined : JSON.stringify(body)) });
  return handler(request, { params: Promise.resolve({ key: key ?? '' }) });
}

const stored = (key: string, over: Record<string, any> = {}) => ({ key, draft: null, published: null, revision: 0, publishedVersion: 0, updatedBy: ADMIN, publishedBy: null, publishedAt: null, ...over });
const legalDoc = (n = 1) => ({ title: t('Privacy'), body: t('Version ' + n + ' of the text.'), effectiveDate: '2026-12-01', version: String(n) });

// ----------------------------------------------------------------------------------------------------------------- list and read

test('the list has every section, Not set until it has a document, with the three states and who and when', async () => {
  sections = [
    stored('hero', { draft: seed.hero, published: seed.hero, revision: 2, publishedVersion: 1, publishedBy: ADMIN, publishedAt: new Date('2026-12-05T10:00:00Z') }),
    stored('faq', { draft: seed.faq, revision: 1 }),
    stored('about', { draft: { ...seed.about, title: t('Edited') }, published: seed.about, revision: 3, publishedVersion: 1 }),
  ];
  const body = await (await call(list.GET!, 'GET', null)).json();
  assert.equal(body.sections.length, 16);
  const byKey = Object.fromEntries(body.sections.map((row: any) => [row.key, row]));
  assert.equal(byKey.hero.state, 'published');
  assert.equal(byKey.hero.publishedBy, 'Olive');
  assert.equal(byKey.faq.state, 'draft_changes');
  assert.equal(byKey.about.state, 'draft_changes');
  assert.equal(byKey.steps.state, 'not_set');
  assert.equal(byKey.steps.updatedBy, null);
  assert.deepEqual(body.groups, ['Site', 'Home page', 'Pages', 'Legal']);
});

test('unauthenticated is 401, an unknown section is 404', async () => {
  assert.equal((await call(list.GET!, 'GET', null, undefined, false)).status, 401);
  assert.equal((await call(section.GET!, 'GET', 'nope')).status, 404);
  assert.equal((await call(section.PUT!, 'PUT', 'nope', { revision: 0, content: {} })).status, 404);
});

test('the editor page of a section nobody has saved opens with empty fields and offers only the right pictures hosts and themes', async () => {
  const view = await (await call(section.GET!, 'GET', 'hero')).json();
  assert.equal(view.state, 'not_set');
  assert.equal(view.hasDraft, false);
  assert.equal(view.content.headline.en, '');
  assert.deepEqual(view.versions, []);
  assert.deepEqual(view.imageHosts, ['res.cloudinary.com']);
  const themes = await (await call(section.GET!, 'GET', 'themes')).json();
  assert.deepEqual(themes.themeChoices.map((c: any) => c.slug).sort(), ['milli', 'noor', 'rang', 'stiletto']);
});

// ----------------------------------------------------------------------------------------------------------------- the capability matrix

test('every level against the list and the editor page: all four may read, an unknown level may not', async () => {
  for (const who of ['owner', 'finance', 'operations', 'customer_support']) {
    level = who;
    assert.equal((await call(list.GET!, 'GET', null)).status, 200, who);
    assert.equal((await call(section.GET!, 'GET', 'hero')).status, 200, who);
  }
  level = 'superuser';
  assert.equal((await call(list.GET!, 'GET', null)).status, 403);
});

test('saving a draft: owner and operations anywhere; customer support only the FAQ and support sections; finance never', async () => {
  const cases: Array<[string, string, number]> = [
    ['owner', 'hero', 200],
    ['owner', 'legal-privacy', 200],
    ['operations', 'hero', 200],
    ['operations', 'legal-terms', 200],
    ['customer_support', 'faq', 200],
    ['customer_support', 'support', 200],
    ['customer_support', 'hero', 403],
    ['customer_support', 'settings', 403],
    ['customer_support', 'testimonials', 403],
    ['customer_support', 'legal-privacy', 403],
    ['finance', 'faq', 403],
    ['finance', 'hero', 403],
  ];
  for (const [who, key, status] of cases) {
    sections = [];
    level = who;
    const content = key.startsWith('legal') ? legalDoc() : (seed[key] ?? {});
    assert.equal((await call(section.PUT!, 'PUT', key, { revision: 0, content })).status, status, who + ' ' + key);
  }
});

test('publishing: owner and operations (not the legal documents for operations); customer support and finance never', async () => {
  const cases: Array<[string, string, number]> = [
    ['owner', 'hero', 200],
    ['owner', 'legal-privacy', 200],
    ['operations', 'hero', 200],
    ['operations', 'legal-privacy', 403],
    ['operations', 'legal-cookies', 403],
    ['customer_support', 'faq', 403],
    ['finance', 'hero', 403],
  ];
  for (const [who, key, status] of cases) {
    sections = [stored(key, { draft: key.startsWith('legal') ? legalDoc() : seed[key], revision: 1 })];
    versions = [];
    level = who;
    assert.equal((await call(publish.POST!, 'POST', key, { revision: 1 })).status, status, who + ' ' + key);
    sections[0]!.published = sections[0]!.published ?? sections[0]!.draft;
    assert.equal((await call(unpublish.POST!, 'POST', key, { revision: sections[0]!.revision })).status === 403, status === 403, 'unpublish ' + who + ' ' + key);
  }
});

test('restore as draft follows the save rule (customer support: FAQ and support only)', async () => {
  versions = [
    { key: 'hero', version: 1, content: seed.hero, publishedBy: ADMIN, publishedAt: new Date() },
    { key: 'faq', version: 1, content: seed.faq, publishedBy: ADMIN, publishedAt: new Date() },
  ];
  level = 'customer_support';
  assert.equal((await call(restore.POST!, 'POST', 'hero', { revision: 0, version: 1 })).status, 403);
  assert.equal((await call(restore.POST!, 'POST', 'faq', { revision: 0, version: 1 })).status, 200);
});

// ----------------------------------------------------------------------------------------------------------------- saving

test('a saved draft is stored, the revision rises, it is audited without copying the text, and the editor page shows it', async () => {
  sections = [stored('hero', { draft: seed.hero, revision: 0 })];
  const content = { ...seed.hero, headline: t('A new headline') };
  const res = await call(section.PUT!, 'PUT', 'hero', { revision: 0, content });
  assert.equal(res.status, 200);
  const view = await res.json();
  assert.equal(view.revision, 1);
  assert.equal(view.state, 'draft_changes');
  assert.equal(view.content.headline.en, 'A new headline');
  assert.equal(sections[0]!.updatedBy, ADMIN);
  assert.equal(audits.length, 1);
  assert.equal(audits[0][0], 'site_content.save_draft');
  assert.equal(audits[0][2], 'hero');
  assert.deepEqual(audits[0][4].changed, ['headline']);
  assert.ok(!JSON.stringify(audits[0][4]).includes('A new headline'), 'the text is not copied into the audit log');
});

test('saving what is already the draft writes nothing and audits nothing', async () => {
  sections = [stored('hero', { draft: seed.hero, revision: 1 })];
  const res = await call(section.PUT!, 'PUT', 'hero', { revision: 1, content: seed.hero });
  assert.equal(res.status, 200);
  assert.equal(audits.length, 0);
  assert.equal(sections[0]!.revision, 1);
});

test('REVISION CONFLICT: a stale revision is 409 and changes nothing, for a save, a publish, an unpublish and a restore', async () => {
  sections = [stored('hero', { draft: seed.hero, published: { ...seed.hero }, revision: 5, publishedVersion: 1 })];
  versions = [{ key: 'hero', version: 1, content: seed.hero, publishedBy: ADMIN, publishedAt: new Date() }];
  const before = JSON.stringify(sections);
  assert.equal((await call(section.PUT!, 'PUT', 'hero', { revision: 4, content: { ...seed.hero, headline: t('x') } })).status, 409);
  assert.equal((await call(publish.POST!, 'POST', 'hero', { revision: 4 })).status, 409);
  assert.equal((await call(unpublish.POST!, 'POST', 'hero', { revision: 4 })).status, 409);
  assert.equal((await call(restore.POST!, 'POST', 'hero', { revision: 4, version: 1 })).status, 409);
  assert.equal(JSON.stringify(sections), before);
  assert.equal(audits.length, 0);
  // Two first saves of a section that has no document: the second finds it created, and is a conflict, not a second document.
  sections = [];
  assert.equal((await call(section.PUT!, 'PUT', 'about', { revision: 0, content: { title: t('One') } })).status, 200);
  assert.equal((await call(section.PUT!, 'PUT', 'about', { revision: 0, content: { title: t('Two') } })).status, 409);
  assert.equal(sections.length, 1);
});

test('a concurrent first write that loses the unique index is a 409, never a 500', async () => {
  const original = SectionModel.findOneAndUpdate;
  SectionModel.findOneAndUpdate = () =>
    chain(() => {
      throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    });
  const res = await call(section.PUT!, 'PUT', 'about', { revision: 0, content: { title: t('One') } });
  SectionModel.findOneAndUpdate = original;
  assert.equal(res.status, 409);
});

test('AUDIT ROLLBACK: when the audit entry cannot be written a new draft is put back and the call fails', async () => {
  sections = [stored('hero', { draft: { ...seed.hero, headline: t('Old draft') }, revision: 3, updatedBy: ADMIN })];
  auditFails = true;
  const res = await call(section.PUT!, 'PUT', 'hero', { revision: 3, content: { ...seed.hero, headline: t('Lost draft') } });
  assert.equal(res.status, 500);
  assert.match((await res.json()).error, /not applied/);
  assert.equal(sections[0]!.draft.headline.en, 'Old draft');
  assert.equal(sections[0]!.revision, 3);
  // A section that did not exist is back to nothing (Not set), not left half made.
  sections = [];
  assert.equal((await call(section.PUT!, 'PUT', 'about', { revision: 0, content: { title: t('X') } })).status, 500);
  assert.equal(sections[0]!.draft, null);
  assert.equal(sections[0]!.revision, 0);
  auditFails = false;
  const list2 = await (await call(list.GET!, 'GET', null)).json();
  assert.equal(list2.sections.find((row: any) => row.key === 'about').state, 'not_set');
});

test('shape errors are 422 with the field path: a tag in the text, a http address, a bad number, an unknown field', async () => {
  const cases: Array<[string, Record<string, unknown>, string]> = [
    ['hero', { headline: t('<script>x</script>') }, 'headline.en'],
    ['settings', { whatsappNumber: '0300-1' }, 'whatsappNumber'],
    ['settings', { social: [{ label: 'X', url: 'http://x.example' }] }, 'social.0.url'],
    ['faq', { items: [{ question: t('q'), answer: t('a'), answerFrom: 'secret' }] }, 'items.0.answerFrom'],
    ['hero', { nonsense: 1 }, 'content'],
  ];
  for (const [key, content, path] of cases) {
    const res = await call(section.PUT!, 'PUT', key, { revision: 0, content });
    assert.equal(res.status, 422, key + ' ' + path);
    assert.ok((await res.json()).issues.some((issue: any) => issue.path === path || issue.path.startsWith(path)), path);
  }
  assert.equal((await call(section.PUT!, 'PUT', 'hero', { content: {} })).status, 422, 'a body with no revision');
  assert.equal(sections.length, 0);
  assert.equal(audits.length, 0);
});

// ----------------------------------------------------------------------------------------------------------------- publishing

test('a draft that passes goes live: the version row, the published copy, the audit entry and the storefront purge', async () => {
  sections = [stored('faq', { draft: seed.faq, revision: 2 })];
  const res = await call(publish.POST!, 'POST', 'faq', { revision: 2 });
  assert.equal(res.status, 200);
  const view = await res.json();
  assert.equal(view.state, 'published');
  assert.equal(view.publishedVersion, 1);
  assert.equal(view.revalidated, true);
  assert.equal(view.changed, true);
  assert.deepEqual(sections[0]!.published, seed.faq);
  assert.equal(sections[0]!.publishedBy, ADMIN);
  assert.equal(versions.length, 1);
  assert.equal(versions[0]!.version, 1);
  assert.equal(audits[0][0], 'site_content.publish');
  assert.equal(audits[0][4].first, true);
  assert.deepEqual(purges, [['site-content:faq']]);
  assert.deepEqual(view.versions.map((v: any) => v.version), [1]);
});

test('a purge that fails does not undo the publish: the answer says revalidated false', async () => {
  sections = [stored('faq', { draft: seed.faq, revision: 0 })];
  purgeOk = false;
  const view = await (await call(publish.POST!, 'POST', 'faq', { revision: 0 })).json();
  assert.equal(view.state, 'published');
  assert.equal(view.revalidated, false);
});

test('PUBLISH VALIDATION: banned claims are blocked with the field and the reason, nothing is written', async () => {
  const phrases = ['Pay with JazzCash', 'We use TCS', 'Automatic WhatsApp messages', 'Trusted by 10,000+ sellers', 'Lorem ipsum dolor', 'Courier booking inside', 'A payment gateway for local payments'];
  for (const phrase of phrases) {
    sections = [stored('about', { draft: { ...seed.about, lead: t(phrase) }, revision: 1 })];
    versions = [];
    const res = await call(publish.POST!, 'POST', 'about', { revision: 1 });
    assert.equal(res.status, 422, phrase);
    const body = await res.json();
    assert.equal(body.code, 'PUBLISH_BLOCKED');
    assert.ok(body.issues.some((issue: any) => issue.path === 'lead.en' && /does not do/.test(issue.message)), phrase);
    assert.equal(sections[0]!.published, null);
    assert.equal(versions.length, 0);
  }
  assert.equal(audits.length, 0);
  assert.equal(purges.length, 0);
});

test('PUBLISH VALIDATION: a testimonial needs its consent box, a legal document cannot be empty, a picture needs alt text, "coming soon" only as a status', async () => {
  const item = { name: 'A seller', role: t('Owner'), quote: t('Good.'), consent: false, photo: null };
  sections = [stored('testimonials', { draft: { eyebrow: t(''), title: t(''), lead: t(''), items: [item] }, revision: 1 })];
  let body = await (await call(publish.POST!, 'POST', 'testimonials', { revision: 1 })).json();
  assert.ok(body.issues.some((issue: any) => issue.path === 'items.0.consent'));

  sections = [stored('legal-terms', { draft: { title: t('Terms'), body: t(''), effectiveDate: '', version: '' }, revision: 1 })];
  const legal = await call(publish.POST!, 'POST', 'legal-terms', { revision: 1 });
  assert.equal(legal.status, 422);
  body = await legal.json();
  for (const path of ['body.en', 'effectiveDate', 'version']) assert.ok(body.issues.some((issue: any) => issue.path === path), path);

  sections = [stored('settings', { draft: { ...seed.settings, logo: { url: 'https://res.cloudinary.com/demo/a.png', alt: t(''), publicId: 'a' } }, revision: 1 })];
  body = await (await call(publish.POST!, 'POST', 'settings', { revision: 1 })).json();
  assert.ok(body.issues.some((issue: any) => issue.path === 'logo.alt.en'));

  sections = [stored('about', { draft: { ...seed.about, lead: t('Online payments are coming soon') }, revision: 1 })];
  assert.equal((await call(publish.POST!, 'POST', 'about', { revision: 1 })).status, 422);

  sections = [stored('integrations', { draft: { eyebrow: t(''), title: t(''), lead: t(''), items: [{ name: 'Alpha', status: 'coming_soon', note: t('') }] }, revision: 1 })];
  assert.equal((await call(publish.POST!, 'POST', 'integrations', { revision: 1 })).status, 200);
});

test('nothing to publish: no draft is 422; a draft equal to the live copy is a no-op', async () => {
  sections = [stored('faq', { revision: 1 })];
  assert.equal((await call(publish.POST!, 'POST', 'faq', { revision: 1 })).status, 422);
  sections = [stored('faq', { draft: seed.faq, published: seed.faq, revision: 1, publishedVersion: 1 })];
  const view = await (await call(publish.POST!, 'POST', 'faq', { revision: 1 })).json();
  assert.equal(view.changed, false);
  assert.equal(versions.length, 0);
  assert.equal(audits.length, 0);
});

test('AUDIT ROLLBACK on publish: the section goes back to what it was and the version row is removed', async () => {
  sections = [stored('faq', { draft: seed.faq, revision: 2 })];
  auditFails = true;
  const res = await call(publish.POST!, 'POST', 'faq', { revision: 2 });
  assert.equal(res.status, 500);
  assert.equal(sections[0]!.published, null);
  assert.equal(sections[0]!.publishedVersion, 0);
  assert.equal(sections[0]!.revision, 2);
  assert.equal(versions.length, 0);
  assert.equal(purges.length, 0, 'the storefront is not told about a publish that did not happen');
});

test('a second publish makes version 2 and keeps the first; the last 20 are kept, a legal document keeps all', async () => {
  sections = [stored('faq', { draft: seed.faq, revision: 0 })];
  await call(publish.POST!, 'POST', 'faq', { revision: 0 });
  for (let n = 2; n <= 25; n++) {
    await call(section.PUT!, 'PUT', 'faq', { revision: sections[0]!.revision, content: { ...seed.faq, title: t('Title ' + n) } });
    await call(publish.POST!, 'POST', 'faq', { revision: sections[0]!.revision });
  }
  assert.equal(sections[0]!.publishedVersion, 25);
  assert.deepEqual(versions.map((row) => row.version).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 6));

  versions = [];
  sections = [stored('legal-privacy', { draft: null, revision: 0 })];
  for (let n = 1; n <= 25; n++) {
    await call(section.PUT!, 'PUT', 'legal-privacy', { revision: sections[0]!.revision, content: legalDoc(n) });
    assert.equal((await call(publish.POST!, 'POST', 'legal-privacy', { revision: sections[0]!.revision })).status, 200, 'publish ' + n);
  }
  assert.equal(versions.length, 25, 'every published legal version is kept');
});

test('unpublish hides the section, keeps its versions and its content as the draft, audits and purges; an unpublished section cannot be unpublished', async () => {
  sections = [stored('faq', { draft: seed.faq, revision: 0 })];
  await call(publish.POST!, 'POST', 'faq', { revision: 0 });
  purges = [];
  audits = [];
  const view = await (await call(unpublish.POST!, 'POST', 'faq', { revision: sections[0]!.revision })).json();
  assert.equal(view.state, 'draft_changes');
  assert.equal(sections[0]!.published, null);
  assert.deepEqual(sections[0]!.draft, seed.faq);
  assert.equal(versions.length, 1);
  assert.equal(audits[0][0], 'site_content.unpublish');
  assert.deepEqual(purges, [['site-content:faq']]);
  assert.equal((await call(unpublish.POST!, 'POST', 'faq', { revision: sections[0]!.revision })).status, 422);
});

test('AUDIT ROLLBACK on unpublish: it is still live afterwards', async () => {
  sections = [stored('faq', { draft: seed.faq, published: seed.faq, revision: 4, publishedVersion: 1 })];
  auditFails = true;
  assert.equal((await call(unpublish.POST!, 'POST', 'faq', { revision: 4 })).status, 500);
  assert.deepEqual(sections[0]!.published, seed.faq);
  assert.equal(sections[0]!.revision, 4);
  assert.equal(purges.length, 0);
});

// ----------------------------------------------------------------------------------------------------------------- restore

test('restore copies a version into the DRAFT only: the live copy is untouched until it is published', async () => {
  const old = { ...seed.faq, title: t('Old title') };
  sections = [stored('faq', { draft: seed.faq, published: seed.faq, revision: 7, publishedVersion: 2 })];
  versions = [
    { key: 'faq', version: 1, content: old, publishedBy: ADMIN, publishedAt: new Date() },
    { key: 'faq', version: 2, content: seed.faq, publishedBy: ADMIN, publishedAt: new Date() },
  ];
  const view = await (await call(restore.POST!, 'POST', 'faq', { revision: 7, version: 1 })).json();
  assert.equal(view.state, 'draft_changes');
  assert.equal(view.content.title.en, 'Old title');
  assert.deepEqual(sections[0]!.published, seed.faq);
  assert.equal(audits[0][0], 'site_content.restore_draft');
  assert.equal(audits[0][4].fromVersion, 1);
  assert.equal(purges.length, 0, 'restoring a draft changes nothing on the site');
  assert.equal((await call(restore.POST!, 'POST', 'faq', { revision: sections[0]!.revision, version: 99 })).status, 404);
});

test('AUDIT ROLLBACK on restore: the draft is what it was', async () => {
  sections = [stored('faq', { draft: seed.faq, revision: 7, publishedVersion: 1 })];
  versions = [{ key: 'faq', version: 1, content: { ...seed.faq, title: t('Old') }, publishedBy: ADMIN, publishedAt: new Date() }];
  auditFails = true;
  assert.equal((await call(restore.POST!, 'POST', 'faq', { revision: 7, version: 1 })).status, 500);
  assert.deepEqual(sections[0]!.draft, seed.faq);
  assert.equal(sections[0]!.revision, 7);
});

// ----------------------------------------------------------------------------------------------------------------- preview and pictures

test('preview: a link to the real page on the storefront with a signed, short-lived token; 503 when it is not set up', async () => {
  const res = await call(previewRoute.POST!, 'POST', 'features');
  assert.equal(res.status, 200);
  const { url, expiresInSeconds } = await res.json();
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'http://localhost:3000');
  assert.equal(parsed.pathname, '/site-preview/features');
  assert.match(parsed.searchParams.get('t') ?? '', /^[0-9]{9,12}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/);
  assert.equal(expiresInSeconds, 900);
  assert.equal(new URL((await (await call(previewRoute.POST!, 'POST', 'hero')).json()).url).pathname, '/site-preview');
  assert.equal(new URL((await (await call(previewRoute.POST!, 'POST', 'legal-privacy')).json()).url).pathname, '/site-preview/legal/privacy');
  delete process.env.SITE_CONTENT_PREVIEW_SECRET;
  assert.equal((await call(previewRoute.POST!, 'POST', 'features')).status, 503);
  assert.equal((await call(previewRoute.POST!, 'POST', 'nope')).status, 404);
});

const upload = (type: string, size: number, name = 'file') => {
  const form = new FormData();
  form.append(name, new Blob([new Uint8Array(size)], { type }), 'a.bin');
  return call(media.POST!, 'POST', null, undefined, true, form);
};

test('picture upload: JPEG, PNG, WebP and GIF up to 10 MB, content.write only; the rest is refused before anything is sent', async () => {
  assert.equal((await upload('image/png', 100)).status, 200);
  assert.equal(uploads, 1);
  assert.equal((await upload('image/svg+xml', 100)).status, 415);
  assert.equal((await upload('application/pdf', 100)).status, 415);
  assert.equal((await upload('image/png', 11 * 1024 * 1024)).status, 413);
  assert.equal((await upload('image/png', 0)).status, 400);
  assert.equal((await upload('image/png', 100, 'other')).status, 400);
  assert.equal(uploads, 1, 'refused files are never sent to the image store');
  level = 'finance';
  assert.equal((await upload('image/png', 100)).status, 403);
  level = 'customer_support';
  assert.equal((await upload('image/png', 100)).status, 200);
});
