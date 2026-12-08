import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeView } from '../../../storefront/lib/site-content-chain';
import { footerModel, heroModel, isLinkLive, settingsModel, shareImage } from '../../../storefront/lib/site-view';
import { EMAIL_SHAPE_MESSAGE, SEND_FAILED, firstInvalidField, readContactAnswer, validateContact } from '../../../storefront/lib/contact-form';
import { faqData, jsonLd, organizationData } from '../../../storefront/lib/structured-data';
import { galleryThemes, toThemeItem } from '../../../storefront/content/marketing/themes';
import { navLinks } from '../../../storefront/content/marketing/nav';
import { buildSeedSections } from '../../../../packages/contracts/src/site-content-seed';
import { publishIssues, readPublicSiteContent } from '../../../../packages/contracts/src/site-content';
import { buildPlatformContactBody } from '../../../../packages/storefront-data/src/domain/platform-contact';

// Sprint 15 phase 4 (marketing redesign): no link to a part that is hidden, the honest picture rules, the contact form's states and the structured data.

const THEMES = ['stiletto', 'milli', 'rang', 'noor'];
const seed = () => buildSeedSections({ themeSlugs: THEMES });
const view = (sections: Record<string, unknown>) => makeView(readPublicSiteContent({ sections }), 'live');
const picture = (alt: string, name = 'shot') => ({ url: 'https://res.cloudinary.com/' + name + '.png', alt: { en: alt, ur: '' }, publicId: name });
const empty = { en: '', ur: '' };

// ------------------------------------------------------------------------------------------------------------------------------ links and hiding

test('with everything published, every header link and every footer link of the seed leads somewhere', () => {
  const site = view(seed());
  assert.deepEqual(navLinks.filter((link) => !isLinkLive(site, link.href)), []);
  const links = seed().footer!.groups.flatMap((group) => group.links.map((link) => link.href));
  assert.deepEqual(links.filter((href) => !isLinkLive(site, href)), []);
});

test('unpublishing a section takes every link to it with it: the header and the footer never disagree', () => {
  const cases: Array<[string, string[]]> = [
    ['faq', ['/#faq']],
    ['features', ['/features']],
    ['themes', ['/themes', '/themes/noor', '/#themes']],
    ['about', ['/about']],
    ['steps', ['/#how-it-works']],
    ['highlights', ['/#features']],
    ['support', ['/#support']],
  ];
  for (const [key, hrefs] of cases) {
    const sections: Record<string, unknown> = { ...seed() };
    delete sections[key];
    const site = view(sections);
    for (const href of hrefs) assert.equal(isLinkLive(site, href), false, key + ' hidden: ' + href);
    const shown = [...navLinks.filter((link) => isLinkLive(site, link.href)).map((link) => link.href), ...footerModel(site, 'Markazify').columns.flatMap((column) => column.links.map((link) => link.href))];
    for (const href of hrefs) assert.ok(!shown.includes(href), key + ' hidden but still linked: ' + href);
  }
});

test('a published section with nothing in it is hidden too (a FAQ with no question, a Themes page with no title)', () => {
  const base = seed();
  assert.equal(isLinkLive(view({ ...base, faq: { ...base.faq!, items: [] } }), '/#faq'), false);
  assert.equal(isLinkLive(view({ ...base, themes: { ...base.themes!, pageTitle: empty } }), '/themes'), false);
  assert.equal(isLinkLive(view({ ...base, support: { ...base.support!, cards: [] } }), '/#support'), false);
});

test('pages that do not depend on the content, and outside addresses, are always live; an unpublished legal page is not', () => {
  const nothing = view({});
  for (const href of ['/', '/pricing', '/contact', '/#pricing', 'https://example.com/help']) assert.equal(isLinkLive(nothing, href), true, href);
  assert.equal(isLinkLive(nothing, '/legal/privacy'), false);
  const published = view({ 'legal-privacy': { title: { en: 'Privacy', ur: '' }, body: { en: 'Text', ur: '' }, effectiveDate: '', version: '' } });
  assert.equal(isLinkLive(published, '/legal/privacy'), true);
});

test('the contact lines of the settings still reach the footer when a group links to a hidden part', () => {
  const base = seed();
  const sections: Record<string, unknown> = { ...base, settings: { ...base.settings!, supportEmail: 'help@example.com' } };
  delete sections.faq;
  const columns = footerModel(view(sections), 'Markazify').columns;
  assert.equal(columns.filter((column) => column.email === 'help@example.com').length, 1);
});

// ------------------------------------------------------------------------------------------------------------------------------ honest pictures

test('the first screen shows a picture only when the owner uploaded one with alt text; the seed has none', () => {
  const base = seed();
  assert.equal(heroModel(view(base))!.screenshot, null);
  assert.deepEqual(heroModel(view({ ...base, hero: { ...base.hero!, screenshot: picture('A demo store') } }))!.screenshot, { url: 'https://res.cloudinary.com/shot.png', alt: 'A demo store' });
  assert.equal(heroModel(view({ ...base, hero: { ...base.hero!, screenshot: picture('') } }))!.screenshot, null);
});

test('a hero picture cannot be published without alt text, or from a host that is not allowed', () => {
  const options = { imageHosts: ['res.cloudinary.com'], themeSlugs: THEMES };
  const hero = seed().hero!;
  assert.deepEqual(publishIssues('hero', hero, options), []);
  assert.deepEqual(publishIssues('hero', { ...hero, screenshot: picture('A demo store') }, options), []);
  assert.ok(publishIssues('hero', { ...hero, screenshot: picture('') }, options).some((issue) => issue.path.startsWith('screenshot')));
  assert.ok(publishIssues('hero', { ...hero, screenshot: { ...picture('A store'), url: 'https://elsewhere.example.com/a.png' } }, options).some((issue) => issue.path.startsWith('screenshot')));
});

test('the picture on a shared link is the hero picture, else the logo, else none', () => {
  const base = seed();
  assert.equal(shareImage(view(base), 'Markazify'), null);
  const logo = view({ ...base, settings: { ...base.settings!, logo: picture('Logo', 'logo') } });
  assert.equal(shareImage(logo, 'Markazify')!.url, 'https://res.cloudinary.com/logo.png');
  const both = view({ ...base, settings: { ...base.settings!, logo: picture('Logo', 'logo') }, hero: { ...base.hero!, screenshot: picture('Store', 'hero') } });
  assert.equal(shareImage(both, 'Markazify')!.url, 'https://res.cloudinary.com/hero.png');
});

test('a theme without an uploaded picture has no picture at all (no bundled screenshot), and is described from the theme list', () => {
  for (const entry of galleryThemes()) {
    const theme = toThemeItem(entry);
    assert.equal(theme.image, null, entry.slug);
    assert.equal('screenshot' in theme, false);
    assert.equal(theme.description, entry.bestFor?.summary, entry.slug);
    assert.deepEqual(theme.suits, entry.bestFor?.niches);
  }
  const given = toThemeItem(galleryThemes()[0]!, { url: 'https://res.cloudinary.com/x.png', alt: 'Example' });
  assert.equal(given.image!.alt, 'Example');
});

// ------------------------------------------------------------------------------------------------------------------------------ the contact form

test('the contact form says what is missing field by field, in the order of the form', () => {
  const errors = validateContact({ name: ' ', email: '', message: '' });
  assert.deepEqual(Object.keys(errors), ['name', 'email', 'message', 'consent']);
  assert.equal(firstInvalidField(errors), 'name');
  assert.equal(validateContact({ name: 'A', email: 'a@b', message: 'Hi', consent: 'on' }).email, EMAIL_SHAPE_MESSAGE);
  const good = validateContact({ name: 'A', email: 'a@b.co', message: 'Hi', consent: 'on' });
  assert.deepEqual(good, {});
  assert.equal(firstInvalidField(good), null);
});

test('the form and the route require the same four things and say them in the same words', () => {
  const full = { name: 'A', email: 'a@b.co', message: 'Hi', consent: 'on' };
  for (const field of ['name', 'email', 'message', 'consent'] as const) {
    const values = { ...full, [field]: '' };
    const server = buildPlatformContactBody(values);
    assert.equal(server.ok, false, field);
    if (!server.ok) {
      assert.equal(server.field, field);
      assert.equal(validateContact(values)[field], server.message);
    }
  }
});

test('only a 2xx is a success; a refusal that names a field is shown on that field, any other above the button', () => {
  assert.deepEqual(readContactAnswer(true, { success: true }), { kind: 'success' });
  assert.deepEqual(readContactAnswer(false, { error: 'Enter your email address.', field: 'email' }), { kind: 'error', message: 'Enter your email address.', errors: { email: 'Enter your email address.' } });
  assert.deepEqual(readContactAnswer(false, { error: 'Please wait a few minutes.' }), { kind: 'error', message: 'Please wait a few minutes.', errors: {} });
  assert.deepEqual(readContactAnswer(false, { error: 'Odd', field: 'website' }), { kind: 'error', message: 'Odd', errors: {} });
  assert.deepEqual(readContactAnswer(false, null), { kind: 'error', message: SEND_FAILED, errors: {} });
});

// ------------------------------------------------------------------------------------------------------------------------------ structured data

test('the organisation data carries only what the site settings really hold', () => {
  const base = seed();
  assert.deepEqual(organizationData(settingsModel(view(base), 'Markazify'), 'https://example.pk/'), { '@context': 'https://schema.org', '@type': 'Organization', name: 'Markazify', url: 'https://example.pk/' });
  const full = view({ ...base, settings: { ...base.settings!, supportEmail: 'help@example.com', logo: picture('Logo', 'logo'), social: [{ label: 'Instagram', url: 'https://instagram.com/x' }] } });
  const data = organizationData(settingsModel(full, 'Markazify'), 'https://example.pk/');
  assert.deepEqual([data.email, data.logo, data.sameAs], ['help@example.com', 'https://res.cloudinary.com/logo.png', ['https://instagram.com/x']]);
});

test('FAQ data exists only while there are questions, and no text can close the script element', () => {
  assert.equal(faqData(null), null);
  assert.equal(faqData([]), null);
  const data = faqData([{ question: 'Q?', answer: '</script><b>' }])!;
  assert.equal(data['@type'], 'FAQPage');
  const text = jsonLd(data);
  assert.ok(!text.includes('<'));
  assert.deepEqual(JSON.parse(text), data);
});

test('the seed does not promise theme pictures: none is uploaded, so none is shown', () => {
  const themes = seed().themes!;
  for (const text of [themes.lead.en, themes.pageLead.en, themes.metaDescription.en]) assert.doesNotMatch(text, /laptop|phone|how (each|it) (theme )?looks/i, text);
  assert.ok(themes.items.every((item) => item.image === null));
});
