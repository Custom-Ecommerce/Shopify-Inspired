import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import { SITE_CONTENT_FETCH_TAGS, makeView, resolveSiteContent, unwrapBody, type ChainDeps } from '../../../storefront/lib/site-content-chain';
import { LAST_GOOD_FILE, createLastGoodStore, defaultCacheDir } from '../../../storefront/lib/site-content-store';
import {
  aboutModel,
  closingModel,
  contactModel,
  faqModel,
  featuresModel,
  footerModel,
  heroModel,
  highlightsModel,
  integrationsModel,
  legalBlocks,
  legalModel,
  picture,
  settingsModel,
  stepsModel,
  supportModel,
  testimonialsModel,
  themesModel,
  words,
} from '../../../storefront/lib/site-view';
import { marketingPaymentCopy } from '../../../storefront/lib/marketing-payments';
import { themeBootScript } from '../../../storefront/lib/theme-boot';
import { buildSeedSections } from '../../../../packages/contracts/src/site-content-seed';
import { SITE_SECTION_KEYS, readPublicSiteContent, siteContentTag, type PublicSiteContent } from '../../../../packages/contracts/src/site-content';
import { parseThemeCookie } from '../../../../packages/design-tokens/src/index';

// Sprint 15 phase 3 (storefront): the resilience chain, the persisted last-good copy, what each part shows (and that an empty part shows nothing), and the
// theme script that lets the marketing pages be static.

const THEMES = ['stiletto', 'milli', 'rang', 'noor'];
const seedContent = (): PublicSiteContent => readPublicSiteContent({ sections: buildSeedSections({ themeSlugs: THEMES }) });
const seedView = () => makeView(seedContent(), 'seed');
const COD = marketingPaymentCopy(false);
const CARD = marketingPaymentCopy(true);

/** A published copy that is easy to tell from the seed. */
const liveBody = (sections: Record<string, unknown>) => ({ data: { sections, publishedAt: {} } });
const edited = { ...buildSeedSections({ themeSlugs: THEMES }), hero: { ...buildSeedSections({ themeSlugs: THEMES }).hero!, headline: { en: 'Edited by the owner', ur: '' } } };

function deps(overrides: Partial<ChainDeps> = {}): ChainDeps & { written: PublicSiteContent[]; reports: string[] } {
  const written: PublicSiteContent[] = [];
  const reports: string[] = [];
  return {
    fetchLive: async () => liveBody(edited),
    readLastGood: async () => null,
    writeLastGood: async (content) => {
      written.push(content);
    },
    seed: seedContent,
    report: (source, reason) => reports.push(source + ': ' + reason),
    ...overrides,
    written,
    reports,
  };
}

// ------------------------------------------------------------------------------------------------------------------------------ the chain

test('1 fresh: the live answer wins, the contract-checked sections are kept, and a good copy is saved for later', async () => {
  const d = deps();
  const view = await resolveSiteContent(d);
  assert.equal(view.source, 'live');
  assert.equal(view.section('hero')?.headline.en, 'Edited by the owner');
  assert.equal(d.written.length, 1);
  assert.equal(d.written[0]!.sections.hero !== undefined, true);
  assert.deepEqual(d.reports, []);
});

test('the fetch tags name the whole site and every section, and a publish drops exactly one section\'s tag', () => {
  assert.equal(SITE_CONTENT_FETCH_TAGS[0], 'site-content');
  for (const key of SITE_SECTION_KEYS) assert.ok(SITE_CONTENT_FETCH_TAGS.includes(siteContentTag(key)), key);
  assert.equal(SITE_CONTENT_FETCH_TAGS.length, SITE_SECTION_KEYS.length + 1);
});

test('a section the live answer leaves out is HIDDEN (unpublished on purpose); the seed is never mixed into a live answer', async () => {
  const { faq: _faq, ...withoutFaq } = edited;
  const view = await resolveSiteContent(deps({ fetchLive: async () => liveBody(withoutFaq) }));
  assert.equal(view.source, 'live');
  assert.equal(view.section('faq'), null);
  assert.equal(faqModel(view, COD), null);
  assert.ok(view.section('hero') !== null);
});

test('a section that does not pass the contract is dropped, not shown broken', async () => {
  const view = await resolveSiteContent(deps({ fetchLive: async () => liveBody({ ...edited, faq: { items: 'not a list' }, about: { title: { en: 'ok', ur: '' }, lead: 5 } }) }));
  assert.equal(view.section('faq'), null);
  assert.equal(view.section('about'), null);
  assert.ok(view.section('hero') !== null);
});

test('2 and 3 backend down: the last good copy is served, and it is the content that was live', async () => {
  const d = deps({ fetchLive: async () => null, readLastGood: async () => liveBody(edited) });
  const view = await resolveSiteContent(d);
  assert.equal(view.source, 'last-good');
  assert.equal(view.section('hero')?.headline.en, 'Edited by the owner');
  assert.equal(d.reports.length, 1);
  assert.match(d.reports[0]!, /last-good/);
  assert.equal(d.written.length, 0, 'an old copy is never written over itself');
});

test('4 backend down and nothing saved: the bundled verified seed, every verified section present', async () => {
  const view = await resolveSiteContent(deps({ fetchLive: async () => null }));
  assert.equal(view.source, 'seed');
  for (const key of ['settings', 'hero', 'highlights', 'steps', 'features', 'faq', 'support', 'about', 'footer', 'themes'] as const) assert.ok(view.section(key) !== null, key);
  for (const key of ['testimonials', 'integrations', 'legal-privacy', 'legal-terms', 'legal-refunds', 'legal-cookies'] as const) assert.equal(view.section(key), null, key + ' is not in the seed');
});

test('every step that can go wrong is a step down, never an error: a fetch that throws, a copy that cannot be read, a copy that cannot be written', async () => {
  const boom = async (): Promise<never> => {
    throw new Error('boom');
  };
  assert.equal((await resolveSiteContent(deps({ fetchLive: boom, readLastGood: boom }))).source, 'seed');
  assert.equal((await resolveSiteContent(deps({ fetchLive: boom, readLastGood: async () => liveBody(edited) }))).source, 'last-good');
  const view = await resolveSiteContent(deps({ writeLastGood: boom }));
  assert.equal(view.source, 'live', 'a disk that cannot be written does not break a page');
});

test('a saved copy that is junk or empty is not used', async () => {
  for (const junk of ['text', 42, [], {}, { data: {} }, { data: { sections: {} } }, { data: { sections: { hero: { nope: 1 } } } }]) {
    const view = await resolveSiteContent(deps({ fetchLive: async () => null, readLastGood: async () => junk }));
    assert.equal(view.source, 'seed', JSON.stringify(junk));
  }
});

test('live content with no section at all means "not set up yet": the seed, not a blank site', async () => {
  for (const body of [liveBody({}), { data: {} }, {}, 'x', []]) {
    const d = deps({ fetchLive: async () => body });
    const view = await resolveSiteContent(d);
    assert.equal(view.source, 'seed', JSON.stringify(body));
    assert.ok(view.section('hero') !== null);
    assert.equal(d.written.length, 0, 'an empty answer is never saved as the last good copy');
  }
});

test('unwrapBody takes { data } or a bare body', () => {
  assert.deepEqual(unwrapBody({ data: { a: 1 } }), { a: 1 });
  assert.deepEqual(unwrapBody({ a: 1 }), { a: 1 });
  assert.equal(unwrapBody(null), null);
});

// ------------------------------------------------------------------------------------------------------------------------------ the persisted copy

test('the last good copy is a real file: written once, read back, and a second write of the same content changes nothing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'site-content-test-'));
  try {
    const store = createLastGoodStore(dir);
    assert.equal(await store.read(), null, 'nothing yet');
    await store.write(seedContent());
    const first = await readFile(join(dir, LAST_GOOD_FILE), 'utf8');
    assert.equal(readPublicSiteContent((await store.read()) as never).sections.hero !== undefined, true);
    await store.write(seedContent());
    assert.equal(await readFile(join(dir, LAST_GOOD_FILE), 'utf8'), first, 'the same content is not written again');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('the whole outage story with the real file: live (saved), then the backend is gone, and the page is the same', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'site-content-test-'));
  try {
    const store = createLastGoodStore(dir);
    const base = { readLastGood: () => store.read(), writeLastGood: (content: PublicSiteContent) => store.write(content), seed: seedContent };
    const before = await resolveSiteContent({ ...base, fetchLive: async () => liveBody(edited) });
    assert.equal(before.source, 'live');
    const during = await resolveSiteContent({ ...base, fetchLive: async () => null });
    assert.equal(during.source, 'last-good');
    assert.equal(heroModel(during)?.headline, 'Edited by the owner');
    assert.deepEqual(faqModel(during, COD), faqModel(before, COD));
    assert.deepEqual(footerModel(during, 'Markazify'), footerModel(before, 'Markazify'));
    // A new process (a restart) finds the same file.
    const restarted = createLastGoodStore(dir);
    const after = await resolveSiteContent({ readLastGood: () => restarted.read(), writeLastGood: async () => undefined, seed: seedContent, fetchLive: async () => null });
    assert.equal(after.source, 'last-good');
    assert.equal(heroModel(after)?.headline, 'Edited by the owner');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a corrupt, oversized or unreadable file is "no copy", and an unwritable folder never throws', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'site-content-test-'));
  try {
    const store = createLastGoodStore(dir);
    await writeFile(join(dir, LAST_GOOD_FILE), '{ not json', 'utf8');
    assert.equal(await store.read(), null);
    await writeFile(join(dir, LAST_GOOD_FILE), JSON.stringify({ x: 'y'.repeat(5 * 1024 * 1024) }), 'utf8');
    assert.equal(await store.read(), null);
    await writeFile(join(dir, LAST_GOOD_FILE), JSON.stringify({ savedAt: 'x' }), 'utf8');
    assert.equal(await store.read(), null);
    // A "folder" that is a file: writing fails and says nothing.
    const blocked = createLastGoodStore(join(dir, LAST_GOOD_FILE, 'inside'));
    await assert.doesNotReject(blocked.write(seedContent()));
    assert.equal(await blocked.read(), null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('the folder is SITE_CONTENT_CACHE_DIR, else a folder in the system temp directory', () => {
  assert.equal(defaultCacheDir({ SITE_CONTENT_CACHE_DIR: ' /data/site ' }), '/data/site');
  assert.match(defaultCacheDir({}), /markazify-site-content$/);
  assert.match(defaultCacheDir({ SITE_CONTENT_CACHE_DIR: '  ' }), /markazify-site-content$/);
});

// ------------------------------------------------------------------------------------------------------------------------------ an empty part shows nothing

const bare = (sections: Record<string, unknown>) => makeView(readPublicSiteContent({ sections }), 'live');

test('EMPTY SECTION HIDES: with nothing published, every part answers null (no heading, no frame, no separator is drawn)', () => {
  const none = bare({});
  assert.equal(heroModel(none), null);
  assert.equal(closingModel(none), null);
  assert.equal(highlightsModel(none), null);
  assert.equal(stepsModel(none, COD), null);
  assert.equal(featuresModel(none, COD), null);
  assert.equal(faqModel(none, COD), null);
  assert.equal(supportModel(none), null);
  assert.equal(aboutModel(none), null);
  assert.equal(testimonialsModel(none), null);
  assert.equal(integrationsModel(none), null);
  assert.equal(themesModel(none, THEMES.map((slug) => ({ slug, label: slug }))), null);
  for (const key of ['legal-privacy', 'legal-terms', 'legal-refunds', 'legal-cookies'] as const) assert.equal(legalModel(none, key), null);
});

test('a section that is published but has no rows hides too (a heading over nothing is never drawn)', () => {
  const empty = bare({
    highlights: { eyebrow: { en: 'x', ur: '' }, title: { en: 'Title', ur: '' }, lead: { en: '', ur: '' }, rows: [] },
    steps: { eyebrow: { en: '', ur: '' }, title: { en: 'Title', ur: '' }, lead: { en: '', ur: '' }, items: [] },
    faq: { eyebrow: { en: '', ur: '' }, title: { en: 'Title', ur: '' }, lead: { en: '', ur: '' }, contactLabel: { en: '', ur: '' }, items: [] },
    support: { eyebrow: { en: '', ur: '' }, title: { en: 'Title', ur: '' }, lead: { en: '', ur: '' }, cards: [], buttonLabel: { en: '', ur: '' } },
    testimonials: { eyebrow: { en: '', ur: '' }, title: { en: 'Title', ur: '' }, lead: { en: '', ur: '' }, items: [] },
    integrations: { eyebrow: { en: '', ur: '' }, title: { en: 'Title', ur: '' }, lead: { en: '', ur: '' }, items: [] },
  });
  assert.equal(highlightsModel(empty), null);
  assert.equal(stepsModel(empty, COD), null);
  assert.equal(faqModel(empty, COD), null);
  assert.equal(supportModel(empty), null);
  assert.equal(testimonialsModel(empty), null);
  assert.equal(integrationsModel(empty), null);
});

test('the seed fills every verified part, and the parts that were never verified (testimonials, integrations, legal) stay hidden', () => {
  const view = seedView();
  assert.ok(heroModel(view) && closingModel(view) && highlightsModel(view) && stepsModel(view, COD) && featuresModel(view, COD) && faqModel(view, COD) && supportModel(view) && aboutModel(view));
  assert.equal(testimonialsModel(view), null);
  assert.equal(integrationsModel(view), null);
  assert.equal(legalModel(view, 'legal-privacy'), null);
  assert.equal(footerModel(view, 'Markazify').legal.length, 0, 'no legal link to a page that is not published');
});

test('a hero with no dashboard rows draws no dashboard; an empty badge is not drawn; a headline is the one thing it cannot do without', () => {
  const base = buildSeedSections({ themeSlugs: THEMES }).hero!;
  const view = bare({ hero: { ...base, dashboardItems: [], badgeStrong: { en: '', ur: '' }, badgeDetail: { en: '', ur: '' } } });
  const hero = heroModel(view)!;
  assert.equal(hero.dashboard, null);
  assert.equal(hero.badge, null);
  assert.equal(heroModel(bare({ hero: { ...base, headline: { en: '  ', ur: '' } } })), null);
});

// ------------------------------------------------------------------------------------------------------------------------------ what is shown

test('only a testimonial the person agreed to is ever shown, even if a row without consent got stored', () => {
  const row = (name: string, consent: boolean) => ({ name, role: { en: 'Seller', ur: '' }, quote: { en: 'Great', ur: '' }, consent, photo: null });
  const view = bare({ testimonials: { eyebrow: { en: '', ur: '' }, title: { en: 'Sellers', ur: '' }, lead: { en: '', ur: '' }, items: [row('Asma', true), row('Bilal', false)] } });
  assert.deepEqual(testimonialsModel(view)!.items.map((item) => item.name), ['Asma']);
  const none = bare({ testimonials: { eyebrow: { en: '', ur: '' }, title: { en: 'Sellers', ur: '' }, lead: { en: '', ur: '' }, items: [row('Bilal', false)] } });
  assert.equal(testimonialsModel(none), null);
});

test('only an integrations row whose status is Coming soon says so; a live one is just listed', () => {
  const view = bare({
    integrations: {
      eyebrow: { en: '', ur: '' },
      title: { en: 'Works with', ur: '' },
      lead: { en: '', ur: '' },
      items: [
        { name: 'Shipper A', status: 'live', note: { en: 'Book from the order', ur: '' } },
        { name: 'Wallet B', status: 'coming_soon', note: { en: '', ur: '' } },
      ],
    },
  });
  assert.deepEqual(integrationsModel(view)!.items.map((item) => [item.name, item.comingSoon]), [['Shipper A', false], ['Wallet B', true]]);
});

test('PAYMENT WORDING follows the real card switch and is never read from the content: a row only points at it', () => {
  const view = seedView();
  const answer = (copy: typeof COD) => faqModel(view, copy)!.items.find((item) => item.question === 'How does Cash on Delivery work?')!.answer;
  assert.equal(answer(COD), COD.faqCashOnDeliveryAnswer);
  assert.equal(answer(CARD), CARD.faqCashOnDeliveryAnswer);
  assert.notEqual(answer(COD), answer(CARD));
  assert.equal(stepsModel(view, COD)!.items.at(-1)!.description, COD.stepReceiveOrdersDescription);
  assert.equal(stepsModel(view, CARD)!.items.at(-1)!.description, CARD.stepReceiveOrdersDescription);
  assert.equal(featuresModel(view, CARD)!.items.find((item) => item.description === CARD.featurePaymentsDescription) !== undefined, true);
  // Whatever an editor typed into a row that points at the platform wording is ignored.
  const tampered = bare({ faq: { eyebrow: { en: '', ur: '' }, title: { en: 'FAQ', ur: '' }, lead: { en: '', ur: '' }, contactLabel: { en: '', ur: '' }, items: [{ question: { en: 'Q?', ur: '' }, answer: { en: 'Pay by card always', ur: '' }, answerFrom: 'payments' }] } });
  assert.equal(faqModel(tampered, COD)!.items[0]!.answer, COD.faqCashOnDeliveryAnswer);
  assert.ok(!/card/i.test(faqModel(tampered, COD)!.items[0]!.answer));
});

test('the footer: link groups from the content, contact lines from the settings, and nothing for a detail that is not set', () => {
  const none = footerModel(seedView(), 'Markazify');
  assert.ok(none.columns.length >= 4);
  assert.ok(none.columns.every((column) => column.whatsapp === undefined && column.email === undefined), 'no WhatsApp or email line without a number');
  const base = buildSeedSections({ themeSlugs: THEMES });
  const view = bare({ ...base, settings: { ...base.settings!, whatsappNumber: '+923001234567', supportEmail: 'help@example.com', social: [{ label: 'Instagram', url: 'https://instagram.com/x' }] } });
  const model = footerModel(view, 'Markazify');
  const support = model.columns.find((column) => column.title === 'Support')!;
  assert.equal(support.whatsapp, '923001234567');
  assert.equal(support.email, 'help@example.com');
  assert.deepEqual(model.social, [{ label: 'Instagram', url: 'https://instagram.com/x' }]);
  // No Support group in the content: the contact lines get a column of their own.
  const noSupport = bare({ ...base, footer: { ...base.footer!, groups: base.footer!.groups.filter((group) => words(group.title) !== 'Support') }, settings: { ...base.settings!, supportEmail: 'help@example.com' } });
  assert.equal(footerModel(noSupport, 'Markazify').columns.at(-1)!.title, 'Contact');
});

test('a footer link to the FAQ block goes when the FAQ is hidden, and a group left with no link goes too', () => {
  const base = buildSeedSections({ themeSlugs: THEMES });
  const hrefs = (view: ReturnType<typeof bare>) => footerModel(view, 'Markazify').columns.flatMap((column) => column.links.map((link) => link.href));
  assert.ok(hrefs(bare(base)).includes('/#faq'), 'the seed footer links to the FAQ');
  const { faq: _faq, ...withoutFaq } = base;
  assert.ok(!hrefs(bare(withoutFaq)).includes('/#faq'));
  const only = bare({ footer: { ...base.footer!, groups: [{ title: { en: 'Resources', ur: '' }, links: [{ label: { en: 'FAQ', ur: '' }, href: '/#faq' }] }] } });
  assert.deepEqual(footerModel(only, 'Markazify').columns, []);
});

test('the contact page: WhatsApp, email and hours come from the settings and are empty (so not drawn) when unset', () => {
  const base = buildSeedSections({ themeSlugs: THEMES });
  const unset = contactModel(bare(base), 'Markazify');
  assert.deepEqual([unset.whatsapp, unset.email, unset.hours], ['', '', '']);
  const set = contactModel(bare({ ...base, settings: { ...base.settings!, whatsappNumber: '923001234567', supportEmail: 'a@b.co', supportHours: { en: 'Mon to Sat', ur: '' } } }), 'Markazify');
  assert.deepEqual([set.whatsapp, set.email, set.hours], ['923001234567', 'a@b.co', 'Mon to Sat']);
  assert.ok(unset.title !== '', 'the words of the page come from the support section');
});

test('legal pages: a published document is shown with its date and version; anything not published is null and the page says so; a document with no body is not published', () => {
  const doc = { title: { en: 'Privacy Policy', ur: '' }, body: { en: '## What we keep\n\nYour order.\n\nNothing else.', ur: '' }, effectiveDate: '2026-12-01', version: '1.0' };
  const view = bare({ 'legal-privacy': doc });
  const model = legalModel(view, 'legal-privacy')!;
  assert.deepEqual([model.title, model.effectiveDate, model.version], ['Privacy Policy', '2026-12-01', '1.0']);
  assert.deepEqual(legalBlocks(model.body), [
    { kind: 'heading', text: 'What we keep' },
    { kind: 'paragraph', text: 'Your order.' },
    { kind: 'paragraph', text: 'Nothing else.' },
  ]);
  assert.equal(legalModel(view, 'legal-terms'), null);
  assert.equal(legalModel(bare({ 'legal-terms': { ...doc, body: { en: '  ', ur: '' } } }), 'legal-terms'), null);
  assert.deepEqual(footerModel(view, 'Markazify').legal, [{ label: 'Privacy Policy', href: '/legal/privacy' }]);
});

test('legal text is plain: markup in it stays text (the page draws it as text nodes only)', () => {
  const blocks = legalBlocks('<script>alert(1)</script>\n\n## <b>Hi</b>');
  assert.deepEqual(blocks, [{ kind: 'paragraph', text: '<script>alert(1)</script>' }, { kind: 'heading', text: '<b>Hi</b>' }]);
});

test('a picture is shown only with an address and alt text; the themes list keeps its order and drops a theme that no longer exists', () => {
  assert.equal(picture({ url: 'https://res.cloudinary.com/a.png', alt: { en: '', ur: '' } }), null);
  assert.equal(picture({ url: '', alt: { en: 'x', ur: '' } }), null);
  assert.deepEqual(picture({ url: 'https://res.cloudinary.com/a.png', alt: { en: 'A shop', ur: '' } }), { url: 'https://res.cloudinary.com/a.png', alt: 'A shop' });
  const base = buildSeedSections({ themeSlugs: THEMES }).themes!;
  const view = bare({ themes: { ...base, items: [{ slug: 'noor', image: { url: 'https://res.cloudinary.com/n.png', alt: { en: 'Noor example', ur: '' }, publicId: 'n' } }, { slug: 'gone', image: null }, { slug: 'stiletto', image: null }] } });
  const model = themesModel(view, THEMES.map((slug) => ({ slug, label: slug.toUpperCase() })))!;
  assert.deepEqual(model.items.map((item) => item.id), ['noor', 'stiletto']);
  assert.equal(model.items[0]!.image?.alt, 'Noor example');
  assert.equal(model.items[1]!.image, null);
});

test('settings: the brand name falls back to the code\'s name, a logo needs alt text, social links need both parts', () => {
  assert.equal(settingsModel(bare({}), 'Markazify').brandName, 'Markazify');
  const base = buildSeedSections({ themeSlugs: THEMES }).settings!;
  const view = bare({ settings: { ...base, brandName: 'Shop Co', logo: { url: 'https://res.cloudinary.com/l.png', alt: { en: '', ur: '' }, publicId: 'l' }, social: [{ label: 'X', url: '' }, { label: 'Y', url: 'https://y.example.com' }] } });
  const model = settingsModel(view, 'Markazify');
  assert.equal(model.brandName, 'Shop Co');
  assert.equal(model.logo, null);
  assert.deepEqual(model.social, [{ label: 'Y', url: 'https://y.example.com' }]);
});

test('Urdu is kept in the content and English is what is shown; with no English the Urdu is used rather than a blank', () => {
  assert.equal(words({ en: 'Hello', ur: 'سلام' }), 'Hello');
  assert.equal(words({ en: '', ur: 'سلام' }), 'سلام');
  assert.equal(words(null), '');
});

// ------------------------------------------------------------------------------------------------------------------------------ the theme script

/** Runs the boot script against a fake document, the way the browser does in <head>. */
function bootWith(cookie: string): { theme: string | null; dark: boolean } {
  const state: { theme: string | null; dark: boolean } = { theme: null, dark: false };
  const documentElement = {
    setAttribute: (name: string, value: string) => {
      if (name === 'data-theme') state.theme = value;
    },
    classList: { add: (name: string) => (name === 'dark' ? (state.dark = true) : undefined) },
  };
  runInNewContext(themeBootScript(), { document: { cookie, documentElement }, decodeURIComponent });
  return state;
}

test('THEME SCRIPT: the user\'s cookie wins over the platform default, with no cookie nothing changes, and junk is ignored', () => {
  assert.deepEqual(bootWith('mz-theme=caffeine.dark'), { theme: 'caffeine', dark: true });
  assert.deepEqual(bootWith('a=1; mz-theme=candyland.light; b=2'), { theme: 'candyland', dark: false });
  assert.deepEqual(bootWith('mz-theme=claude.'), { theme: 'claude', dark: false });
  assert.deepEqual(bootWith('mz-theme=.dark'), { theme: null, dark: true });
  assert.deepEqual(bootWith(''), { theme: null, dark: false });
  assert.deepEqual(bootWith('other=caffeine.dark'), { theme: null, dark: false });
  assert.deepEqual(bootWith('mz-theme=notatheme.sepia'), { theme: null, dark: false });
  assert.deepEqual(bootWith('mz-theme=caffeine.dark.extra'), { theme: null, dark: false });
  assert.deepEqual(bootWith('mz-theme=' + 'x'.repeat(60)), { theme: null, dark: false });
  assert.deepEqual(bootWith('mz-theme=%E0%A4%A'), { theme: null, dark: false }, 'a cookie that cannot be decoded is ignored, never thrown');
});

test('the theme script agrees with the platform parser for every combination (so the server and the browser can never disagree)', () => {
  for (const theme of ['', 'amber-minimal', 'caffeine', 'candyland', 'claude', 'nope']) {
    for (const mode of ['', 'light', 'dark', 'system', 'nope']) {
      const value = theme + '.' + mode;
      const expected = parseThemeCookie(value);
      const got = bootWith('mz-theme=' + encodeURIComponent(value));
      assert.equal(got.theme, expected.theme, value);
      assert.equal(got.dark, expected.mode === 'dark', value);
    }
  }
});

test('the script is one short line, with no external address and nothing that reads the page', () => {
  const script = themeBootScript();
  assert.ok(script.length < 700, 'tiny: ' + script.length);
  assert.ok(!script.includes('\n'));
  assert.ok(!/https?:|fetch|XMLHttpRequest|innerHTML/.test(script));
  const storageKeys = [...script.matchAll(/L\.(?:get|set|remove)Item\('([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(storageKeys)].sort(), ['mz-seed', 'theme'], 'the only things it keeps are the mode and where the mode came from');
});

/** The boot script with a browser storage, the way next-themes finds it: what is stored under "theme" afterwards is the mode it applies. */
function bootStorage(cookie: string, stored: Record<string, string> = {}): Record<string, string> {
  const store: Record<string, string> = { ...stored };
  const localStorage = {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
  };
  const documentElement = { setAttribute: () => undefined, classList: { add: () => undefined } };
  runInNewContext(themeBootScript(), { document: { cookie, documentElement }, decodeURIComponent, localStorage });
  return store;
}

test('THEME SCRIPT: the light or dark of the cookie is handed to next-themes, so it is not undone after the head script', () => {
  assert.deepEqual(bootStorage('mz-theme=caffeine.dark'), { theme: 'dark', 'mz-seed': 'dark' });
  assert.deepEqual(bootStorage('mz-theme=.light'), { theme: 'light', 'mz-seed': 'light' });
  assert.deepEqual(bootStorage(''), {}, 'no cookie: nothing is stored, the system setting decides');
  assert.deepEqual(bootStorage('mz-theme=claude.'), {});
  assert.deepEqual(bootStorage('mz-theme=claude.system'), {});
});

test('THEME SCRIPT: the cookie keeps deciding until the visitor picks something else on this site, and that choice stays', () => {
  const seeded = { theme: 'dark', 'mz-seed': 'dark' };
  assert.deepEqual(bootStorage('mz-theme=.light', seeded), { theme: 'light', 'mz-seed': 'light' }, 'the portal choice changed');
  assert.deepEqual(bootStorage('', seeded), {}, 'the portal went back to the default');
  const toggled = { theme: 'light', 'mz-seed': 'dark' };
  assert.deepEqual(bootStorage('mz-theme=.dark', toggled), toggled, 'a choice made with the toggle here is left alone');
  assert.deepEqual(bootStorage('mz-theme=.dark', { theme: 'system' }), { theme: 'system' });
});
