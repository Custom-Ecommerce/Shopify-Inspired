import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOMER_SUPPORT_SECTIONS,
  LEGAL_SECTION_KEYS,
  SITE_CONTENT_SCHEMAS,
  SITE_SECTION_KEYS,
  SITE_SECTION_META,
  canWriteSection,
  isHttpsUrl,
  parseSiteContent,
  publishCapabilityFor,
  publishIssues,
  readPublicSiteContent,
  sameContent,
  sectionState,
} from '../src/site-content';
import { buildSeedSections } from '../src/site-content-seed';
import { CLAIM_RULES, findClaims } from '../src/claim-rules';

const THEMES = ['stiletto', 'milli', 'rang', 'noor'];
const OPTIONS = { imageHosts: ['res.cloudinary.com'], themeSlugs: THEMES };
const seed = buildSeedSections({ themeSlugs: THEMES }) as Record<string, unknown>;
const t = (en: string, ur = '') => ({ en, ur });
const pic = (overrides: Record<string, unknown> = {}) => ({ url: 'https://res.cloudinary.com/demo/image/upload/a.png', alt: t('A theme'), publicId: 'a', ...overrides });
const legal = (overrides: Record<string, unknown> = {}) => ({ title: t('Privacy Policy'), body: t('We keep what you send us in order to answer you.'), effectiveDate: '2026-12-01', version: '1', ...overrides });

test('the sixteen sections each have a schema, a label and a preview path', () => {
  assert.equal(SITE_SECTION_KEYS.length, 16);
  for (const key of SITE_SECTION_KEYS) {
    assert.ok(SITE_CONTENT_SCHEMAS[key], key);
    assert.ok(SITE_SECTION_META[key].label.length > 0 && SITE_SECTION_META[key].previewPath.startsWith('/'), key);
  }
  assert.deepEqual([...LEGAL_SECTION_KEYS], ['legal-privacy', 'legal-terms', 'legal-refunds', 'legal-cookies']);
});

test('every seeded section is valid in shape and can be published (the verified copy passes its own rules)', () => {
  for (const [key, content] of Object.entries(seed)) {
    const parsed = parseSiteContent(key as (typeof SITE_SECTION_KEYS)[number], content);
    assert.ok(parsed.ok, key + ': ' + JSON.stringify(parsed));
    assert.deepEqual(publishIssues(key as (typeof SITE_SECTION_KEYS)[number], content, OPTIONS), [], key);
  }
});

test('the seed has nothing the owner has not verified: no logo, contact, testimonial, integration, legal text or picture', () => {
  assert.equal(seed.testimonials, undefined);
  assert.equal(seed.integrations, undefined);
  for (const key of LEGAL_SECTION_KEYS) assert.equal(seed[key], undefined, key);
  const settings = seed.settings as { logo: unknown; supportEmail: string; whatsappNumber: string; social: unknown[] };
  assert.equal(settings.logo, null);
  assert.equal(settings.supportEmail, '');
  assert.equal(settings.whatsappNumber, '');
  assert.deepEqual(settings.social, []);
  for (const item of (seed.themes as { items: Array<{ image: unknown }> }).items) assert.equal(item.image, null);
  const text = JSON.stringify(seed);
  assert.ok(!/by card|card payment|card checkout|stripe|coming soon|jazz|easypaisa/i.test(text), 'no payment-card, wallet or roadmap wording in the seed');
});

test('the seed takes the three payment sentences from the platform, not from text', () => {
  const steps = seed.steps as { items: Array<{ descriptionFrom: string; description: { en: string } }> };
  const faq = seed.faq as { items: Array<{ answerFrom: string; answer: { en: string } }> };
  const features = seed.features as { items: Array<{ descriptionFrom: string; description: { en: string } }> };
  assert.equal(steps.items.filter((i) => i.descriptionFrom === 'payments').length, 1);
  assert.equal(faq.items.filter((i) => i.answerFrom === 'payments').length, 1);
  assert.equal(features.items.filter((i) => i.descriptionFrom === 'payments').length, 1);
  for (const row of [...steps.items, ...features.items]) if (row.descriptionFrom === 'payments') assert.equal(row.description.en, '');
  for (const row of faq.items) if (row.answerFrom === 'payments') assert.equal(row.answer.en, '');
});

test('the seed is deterministic (seeding twice builds the same documents)', () => {
  assert.ok(sameContent(buildSeedSections({ themeSlugs: THEMES }), buildSeedSections({ themeSlugs: THEMES })));
});

// ----------------------------------------------------------------------------------------------------------------- shape

test('a draft may be unfinished: an empty section is valid in shape but cannot be published', () => {
  const parsed = parseSiteContent('hero', {});
  assert.ok(parsed.ok);
  if (parsed.ok) {
    const issues = publishIssues('hero', parsed.content, OPTIONS);
    assert.ok(issues.some((i) => i.path === 'headline.en'));
    assert.ok(issues.some((i) => i.path === 'primaryCta.en'));
  }
});

test('shape: unknown fields, angle brackets, long text, a http link and a bad social address are refused', () => {
  assert.ok(!parseSiteContent('hero', { ...(seed.hero as object), extra: 1 }).ok, 'strict');
  assert.ok(!parseSiteContent('hero', { headline: t('<b>Hi</b>') }).ok, 'plain text only');
  assert.ok(!parseSiteContent('hero', { headline: t('x'.repeat(121)) }).ok, 'length');
  assert.ok(!parseSiteContent('settings', { social: [{ label: 'X', url: 'http://example.com' }] }).ok, 'https only');
  assert.ok(!parseSiteContent('settings', { social: [{ label: 'X', url: 'javascript:alert(1)' }] }).ok);
  assert.ok(parseSiteContent('settings', { social: [{ label: 'Facebook', url: 'https://facebook.com/markazify' }] }).ok);
  assert.ok(!parseSiteContent('settings', { whatsappNumber: '0300-1234567' }).ok, 'digits only');
  assert.ok(parseSiteContent('settings', { whatsappNumber: '923001234567' }).ok);
  assert.ok(!parseSiteContent('settings', { supportEmail: 'not an email' }).ok);
  assert.ok(!parseSiteContent('legal-privacy', legal({ effectiveDate: '1 December' })).ok);
  assert.ok(!parseSiteContent('footer', { groups: [{ title: t('A'), links: [{ label: t('B'), href: '//evil.example' }] }] }).ok, 'no protocol-relative link');
  assert.ok(!parseSiteContent('footer', { groups: [{ title: t('A'), links: [{ label: t('B'), href: 'http://example.com' }] }] }).ok);
  assert.ok(parseSiteContent('footer', { groups: [{ title: t('A'), links: [{ label: t('B'), href: '/#faq' }] }] }).ok);
  assert.ok(!parseSiteContent('integrations', { items: [{ name: 'A', status: 'beta' }] }).ok, 'status is live or coming_soon');
  assert.ok(!parseSiteContent('faq', { items: Array.from({ length: 21 }, () => ({ question: t('q'), answer: t('a') })) }).ok, 'row limit');
});

test('isHttpsUrl: https with a host, no spaces, no credentials', () => {
  assert.equal(isHttpsUrl('https://example.com/a'), true);
  assert.equal(isHttpsUrl('http://example.com'), false);
  assert.equal(isHttpsUrl('https://user:pw@example.com'), false);
  assert.equal(isHttpsUrl('https://localhost'), false);
  assert.equal(isHttpsUrl('https://exa mple.com'), false);
  assert.equal(isHttpsUrl('ftp://example.com'), false);
});

// ----------------------------------------------------------------------------------------------------------------- publish checks

test('banned claims are blocked at publish, with the field and the reason, in English and in Urdu text', () => {
  const cases: Array<[string, string]> = [
    ['Pay with JazzCash or EasyPaisa', 'wallet-names'],
    ['We ship with TCS and Leopards', 'courier-names'],
    ['Automatic WhatsApp order messages', 'auto-whatsapp'],
    ['Courier booking from the dashboard', 'courier-booking'],
    ['Accept every local payment through our payment gateway', 'payment-gateway'],
    ['Trusted by 10,000+ sellers', 'social-proof'],
    ['Lorem ipsum dolor sit amet', 'placeholder-copy'],
    ['Quote from John Doe', 'placeholder-copy'],
    ['Auto-confirm every order', 'auto-whatsapp'],
  ];
  for (const [phrase] of cases) {
    const content = { ...(seed.hero as object), lead: t(phrase) };
    const issues = publishIssues('hero', content, OPTIONS);
    assert.ok(issues.some((i) => i.path === 'lead.en' && /does not do/.test(i.message)), phrase + ' -> ' + JSON.stringify(issues));
    const urdu = publishIssues('hero', { ...(seed.hero as object), lead: t('Fine text', phrase) }, OPTIONS);
    assert.ok(urdu.some((i) => i.path === 'lead.ur'), 'Urdu text is checked too: ' + phrase);
  }
  for (const [phrase, rule] of cases) assert.ok(findClaims(phrase).some((h) => h.rule === rule), phrase + ' -> ' + rule);
});

test('"coming soon" is allowed only as the status of an integrations row, never as free text', () => {
  const freeText = publishIssues('about', { ...(seed.about as object), lead: t('Online payments are coming soon') }, OPTIONS);
  assert.ok(freeText.some((i) => i.path === 'lead.en'));
  const inNote = publishIssues('integrations', { items: [{ name: 'Alpha', status: 'live', note: t('Coming soon next month') }] }, OPTIONS);
  assert.ok(inNote.some((i) => i.path === 'items.0.note.en'), 'a note cannot carry the label');
  const status = publishIssues('integrations', { items: [{ name: 'Alpha', status: 'coming_soon', note: t('') }] }, OPTIONS);
  assert.deepEqual(status, []);
});

test('an integrations row marked coming_soon may name a roadmap wallet or courier; a live one may not', () => {
  assert.deepEqual(publishIssues('integrations', { items: [{ name: 'JazzCash', status: 'coming_soon', note: t('') }] }, OPTIONS), []);
  const live = publishIssues('integrations', { items: [{ name: 'JazzCash', status: 'live', note: t('') }] }, OPTIONS);
  assert.ok(live.some((i) => i.path === 'items.0.name'));
  const courier = publishIssues('integrations', { items: [{ name: 'TCS', status: 'live', note: t('') }] }, OPTIONS);
  assert.ok(courier.length > 0);
});

test('card wording typed by an admin is allowed by the shared rules (it is the source files that may not type it) and the payment rows take the platform wording', () => {
  assert.ok(CLAIM_RULES.find((r) => r.id === 'card-wording')?.scope, 'card wording is a source-scan rule');
  const faq = seed.faq as { items: Array<Record<string, unknown>> };
  const twoFromPayments = { ...faq, items: faq.items.map((row) => ({ ...row, answerFrom: 'payments' })) };
  const issues = publishIssues('faq', twoFromPayments, OPTIONS);
  assert.ok(issues.some((i) => /Only one row/.test(i.message)));
});

test('a row that takes the platform payment wording may leave its own text empty; a plain row may not', () => {
  const steps = seed.steps as { items: Array<Record<string, unknown>> };
  assert.deepEqual(publishIssues('steps', steps, OPTIONS), []);
  const broken = { ...steps, items: [{ ...steps.items[0]!, title: t('') }, ...steps.items.slice(1)] };
  assert.ok(publishIssues('steps', broken, OPTIONS).some((i) => i.path === 'items.0.title.en'));
  const emptyPlain = { ...steps, items: [{ ...steps.items[0]!, description: t('') }, ...steps.items.slice(1)] };
  assert.ok(publishIssues('steps', emptyPlain, OPTIONS).some((i) => i.path === 'items.0.description.en'));
});

test('testimonials: consent is required on every item, and a picture needs an allowed host and alt text', () => {
  const item = { name: 'A seller', role: t('Owner'), quote: t('It saves me time.'), consent: true, photo: null };
  assert.deepEqual(publishIssues('testimonials', { items: [item] }, OPTIONS), []);
  const noConsent = publishIssues('testimonials', { items: [{ ...item, consent: false }] }, OPTIONS);
  assert.ok(noConsent.some((i) => i.path === 'items.0.consent'));
  const missing = publishIssues('testimonials', { items: [{ ...item }, { ...item, name: 'B' }].map((x, i) => (i === 1 ? { ...x, consent: undefined } : x)) }, OPTIONS);
  assert.ok(missing.some((i) => i.path === 'items.1.consent'));
  assert.ok(publishIssues('testimonials', { items: [{ ...item, photo: pic({ url: 'https://evil.example/a.png' }) }] }, OPTIONS).some((i) => i.path === 'items.0.photo.url'));
  assert.ok(publishIssues('testimonials', { items: [{ ...item, photo: pic({ alt: t('') }) }] }, OPTIONS).some((i) => i.path === 'items.0.photo.alt.en'));
  assert.deepEqual(publishIssues('testimonials', { items: [{ ...item, photo: pic() }] }, OPTIONS), []);
  assert.deepEqual(publishIssues('testimonials', { items: [] }, OPTIONS), [], 'an empty list is publishable: the site hides it');
});

test('a legal document cannot be published empty, and needs a title, a date and a version', () => {
  assert.deepEqual(publishIssues('legal-privacy', legal(), OPTIONS), []);
  const empty = publishIssues('legal-terms', legal({ body: t('') }), OPTIONS);
  assert.ok(empty.some((i) => i.path === 'body.en'));
  const blank = publishIssues('legal-terms', {}, OPTIONS).map((i) => i.path);
  for (const path of ['title.en', 'body.en', 'effectiveDate', 'version']) assert.ok(blank.includes(path), path);
  assert.ok(publishIssues('legal-refunds', legal({ body: t('Refunds in 7 days. Trusted by 500+ stores.') }), OPTIONS).length > 0, 'the claim rules apply to legal text too');
});

test('themes: only real themes, each once; a picture must have alt text', () => {
  const ok = { ...(seed.themes as object), items: [{ slug: 'rang', image: pic() }, { slug: 'noor', image: null }] };
  assert.deepEqual(publishIssues('themes', ok, OPTIONS), []);
  const bad = publishIssues('themes', { ...ok, items: [{ slug: 'nope', image: null }, { slug: 'rang', image: null }, { slug: 'rang', image: null }] }, OPTIONS);
  assert.ok(bad.some((i) => i.path === 'items.0.slug'));
  assert.ok(bad.some((i) => i.path === 'items.2.slug' && /already/.test(i.message)));
  assert.ok(publishIssues('themes', { ...ok, items: [{ slug: 'rang', image: pic({ alt: t('  ') }) }] }, OPTIONS).some((i) => i.path === 'items.0.image.alt.en'));
  assert.ok(publishIssues('themes', { ...ok, items: [{ slug: 'rang', image: pic({ url: 'http://res.cloudinary.com/a.png' }) }] }, OPTIONS).some((i) => i.path === 'items.0.image.url'));
});

test('settings: a logo needs alt text and an uploaded address; a social link needs its address', () => {
  const base = seed.settings as Record<string, unknown>;
  assert.deepEqual(publishIssues('settings', base, OPTIONS), []);
  assert.ok(publishIssues('settings', { ...base, logo: pic({ alt: t('') }) }, OPTIONS).some((i) => i.path === 'logo.alt.en'));
  assert.ok(publishIssues('settings', { ...base, social: [{ label: 'Facebook', url: '' }] }, OPTIONS).some((i) => i.path === 'social.0.url'));
  assert.ok(publishIssues('settings', { ...base, brandName: '' }, OPTIONS).some((i) => i.path === 'brandName'));
});

test('a section whose main list is empty cannot be published (the section would be a heading with nothing under it)', () => {
  for (const [key, list] of [['steps', 'items'], ['features', 'items'], ['faq', 'items'], ['highlights', 'rows'], ['footer', 'groups']] as const) {
    const issues = publishIssues(key, { ...(seed[key] as object), [list]: [] }, OPTIONS);
    assert.ok(issues.some((i) => i.path === list), key);
  }
});

// ----------------------------------------------------------------------------------------------------------------- permissions and state

test('who may save which section, and which capability publishes it', () => {
  const owner = ['content.read', 'content.write', 'content.publish', 'legal.publish'];
  const operations = ['content.read', 'content.write', 'content.publish'];
  const support = ['content.read', 'content.write'];
  const finance = ['content.read'];
  for (const key of SITE_SECTION_KEYS) {
    assert.equal(canWriteSection('owner', owner, key), true, 'owner ' + key);
    assert.equal(canWriteSection('finance', finance, key), false, 'finance ' + key);
  }
  for (const key of SITE_SECTION_KEYS) {
    assert.equal(canWriteSection('operations', operations, key), true, 'operations ' + key);
    assert.equal(canWriteSection('customer_support', support, key), (CUSTOMER_SUPPORT_SECTIONS as readonly string[]).includes(key), 'support ' + key);
  }
  assert.deepEqual([...CUSTOMER_SUPPORT_SECTIONS], ['faq', 'support']);
  assert.equal(publishCapabilityFor('hero'), 'content.publish');
  assert.equal(publishCapabilityFor('legal-cookies'), 'legal.publish');
});

test('state: not set, draft changes, published', () => {
  assert.equal(sectionState(null, null), 'not_set');
  assert.equal(sectionState({ a: 1 }, null), 'draft_changes');
  assert.equal(sectionState({ a: 1 }, { a: 2 }), 'draft_changes');
  assert.equal(sectionState({ a: 1, b: [2] }, { b: [2], a: 1 }), 'published');
  assert.equal(sectionState(null, { a: 1 }), 'published');
});

test('the public reader keeps only known sections that parse, and drops everything else', () => {
  const read = readPublicSiteContent({
    sections: { hero: seed.hero, faq: { items: 'nope' }, mystery: { a: 1 }, about: null, footer: { groups: [], secret: 'x' } },
    publishedAt: { hero: '2026-12-06T00:00:00.000Z', faq: '2026-12-06T00:00:00.000Z' },
    draft: { hero: {} },
  });
  assert.deepEqual(Object.keys(read.sections), ['hero']);
  assert.equal(read.publishedAt.hero, '2026-12-06T00:00:00.000Z');
  assert.deepEqual(readPublicSiteContent(null), { sections: {}, publishedAt: {} });
  assert.deepEqual(readPublicSiteContent('x'), { sections: {}, publishedAt: {} });
});
