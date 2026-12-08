import { z } from 'zod';
import { findClaims } from './claim-rules';

/**
 * Sprint 15 phase 3: "Site content". The Markazify marketing site's words and pictures are data an admin edits, not text typed in code. This module is
 * the whole contract and is pure (no I/O): the sections and their keys, the shape of each one, who may edit which, the publish checks, and the public view.
 *
 * A section is ONE document (key unique) with a draft and a published copy, a revision (compare-and-set), who saved and who published and when, and
 * the published versions (the last HISTORY_LIMIT; a legal document keeps every one). Plans and prices are never in here (they are read from the real plans), and
 * the payment wording is never in here either (it follows the platform's card switch: lib/marketing-payments.ts), so an item can only POINT at it:
 * descriptionFrom / answerFrom = 'payments'.
 *
 * English is required on every text field; Urdu is optional ('' = none). Text is plain: no < or >. A link is a path on the site or an https address.
 */

// ------------------------------------------------------------------------------------------------------------------------------ the sections

export const SITE_SECTION_KEYS = [
  'settings',
  'hero',
  'highlights',
  'steps',
  'features',
  'faq',
  'support',
  'about',
  'footer',
  'testimonials',
  'integrations',
  'themes',
  'legal-privacy',
  'legal-terms',
  'legal-refunds',
  'legal-cookies',
] as const;
export type SiteSectionKey = (typeof SITE_SECTION_KEYS)[number];

export const LEGAL_SECTION_KEYS = ['legal-privacy', 'legal-terms', 'legal-refunds', 'legal-cookies'] as const;
export type LegalSectionKey = (typeof LEGAL_SECTION_KEYS)[number];

export const SITE_SECTION_GROUPS = ['Site', 'Home page', 'Pages', 'Legal'] as const;

export interface SiteSectionMeta {
  label: string;
  description: string;
  group: (typeof SITE_SECTION_GROUPS)[number];
  /** The marketing page that shows this section (the Preview opens it). */
  previewPath: string;
  legal: boolean;
}

export const SITE_SECTION_META: Readonly<Record<SiteSectionKey, SiteSectionMeta>> = Object.freeze({
  settings: { label: 'Site settings', description: 'Brand name, tagline, logo, support email, WhatsApp number, social links and support hours.', group: 'Site', previewPath: '/', legal: false },
  hero: { label: 'Home hero', description: 'The first screen of the home page and its picture, the dashboard list and the closing call to action.', group: 'Home page', previewPath: '/', legal: false },
  highlights: { label: 'Home highlights', description: 'The three feature rows under the hero.', group: 'Home page', previewPath: '/', legal: false },
  steps: { label: 'How it works', description: 'The numbered steps from sign-up to the first order.', group: 'Home page', previewPath: '/', legal: false },
  features: { label: 'Features page', description: 'The heading and the feature cards of the Features page.', group: 'Pages', previewPath: '/features', legal: false },
  faq: { label: 'FAQ', description: 'The questions and answers on the home page and the Pricing page.', group: 'Home page', previewPath: '/pricing', legal: false },
  support: { label: 'Support and contact', description: 'The support block on the home page and the text of the Contact page.', group: 'Pages', previewPath: '/contact', legal: false },
  about: { label: 'About page', description: 'The About page.', group: 'Pages', previewPath: '/about', legal: false },
  footer: { label: 'Footer', description: 'The link groups in the footer.', group: 'Site', previewPath: '/', legal: false },
  testimonials: { label: 'Testimonials', description: 'What sellers say. Each one needs the consent box ticked. Hidden while empty.', group: 'Home page', previewPath: '/', legal: false },
  integrations: { label: 'Integrations', description: 'The only place a "Coming soon" label may be used. Hidden while empty.', group: 'Home page', previewPath: '/', legal: false },
  themes: { label: 'Themes showcase', description: 'Which themes the site shows, in which order, with a picture and alt text for each.', group: 'Pages', previewPath: '/themes', legal: false },
  'legal-privacy': { label: 'Privacy policy', description: 'Owner only. Every published version is kept.', group: 'Legal', previewPath: '/legal/privacy', legal: true },
  'legal-terms': { label: 'Terms of service', description: 'Owner only. Every published version is kept.', group: 'Legal', previewPath: '/legal/terms', legal: true },
  'legal-refunds': { label: 'Refund policy', description: 'Owner only. Every published version is kept.', group: 'Legal', previewPath: '/legal/refunds', legal: true },
  'legal-cookies': { label: 'Cookie policy', description: 'Owner only. Every published version is kept.', group: 'Legal', previewPath: '/legal/cookies', legal: true },
});

export const isSiteSectionKey = (value: unknown): value is SiteSectionKey => typeof value === 'string' && (SITE_SECTION_KEYS as readonly string[]).includes(value);
export const isLegalSectionKey = (value: unknown): value is LegalSectionKey => typeof value === 'string' && (LEGAL_SECTION_KEYS as readonly string[]).includes(value);

/** The URL of a legal document on the marketing site. */
export const LEGAL_PATH: Readonly<Record<LegalSectionKey, string>> = Object.freeze({
  'legal-privacy': '/legal/privacy',
  'legal-terms': '/legal/terms',
  'legal-refunds': '/legal/refunds',
  'legal-cookies': '/legal/cookies',
});

/** Customer support may edit the drafts of these two sections and nothing else. */
export const CUSTOMER_SUPPORT_SECTIONS: readonly SiteSectionKey[] = ['faq', 'support'];

/** How many published versions a section keeps (a legal document keeps all of them). */
export const HISTORY_LIMIT = 20;

/** The only label a status can put on the site. The marketing files never type it (the claims guard bans the words there). */
export const COMING_SOON_LABEL = 'Coming soon';

export const SITE_CAPABILITY_READ = 'content.read';
export const SITE_CAPABILITY_WRITE = 'content.write';
export const SITE_CAPABILITY_PUBLISH = 'content.publish';
export const SITE_CAPABILITY_LEGAL = 'legal.publish';

/** The capability a publish of this section needs: a legal document needs its own, owner only. */
export const publishCapabilityFor = (key: SiteSectionKey): string => (isLegalSectionKey(key) ? SITE_CAPABILITY_LEGAL : SITE_CAPABILITY_PUBLISH);

/** Whether a level (by its capabilities) may SAVE a draft of this section: content.write, and for customer support only its two sections. Publishing a legal document is separate (legal.publish, owner only). */
export function canWriteSection(level: string, capabilities: readonly string[], key: SiteSectionKey): boolean {
  if (!capabilities.includes(SITE_CAPABILITY_WRITE)) return false;
  if (level === 'customer_support') return CUSTOMER_SUPPORT_SECTIONS.includes(key);
  return true;
}

// ------------------------------------------------------------------------------------------------------------------------------ field shapes

const plain = (value: string): boolean => !/[<>]/.test(value);
const PLAIN_MESSAGE = 'Use plain text: < and > are not allowed.';

/** A line of plain text. */
const line = (max: number) => z.string().trim().max(max, 'At most ' + max + ' characters.').refine(plain, PLAIN_MESSAGE);

/** English (required before publishing) and Urdu (optional). */
export const siteTextSchema = (max: number) => z.object({ en: line(max), ur: line(max).default('') }).strict();
export type SiteText = { en: string; ur: string };
const text = siteTextSchema;

/** A path on the site ("/pricing", "/#faq") or an https address. */
export const SITE_LINK_PATTERN = /^\/(?!\/)[A-Za-z0-9\-._~/#?=&%]*$/;

export function isHttpsUrl(value: string): boolean {
  if (value.length > 500 || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.username === '' && url.password === '' && url.hostname.includes('.');
  } catch {
    return false;
  }
}

const httpsUrl = z.string().trim().max(500).refine((value) => value === '' || isHttpsUrl(value), 'Use a full https:// address.');
const siteLink = z.string().trim().max(300).refine((value) => value === '' || SITE_LINK_PATTERN.test(value) || isHttpsUrl(value), 'Use a path on the site such as /pricing, or a full https:// address.');

/** A picture. The address comes from the upload (https, an allowed host: checked at publish); the alt text is required at publish. */
export const siteImageSchema = z
  .object({ url: httpsUrl, alt: text(160), publicId: z.string().trim().max(200).default('') })
  .strict();
export type SiteImage = z.output<typeof siteImageSchema>;
const image = siteImageSchema.nullable();

const PAYMENT_SOURCES = ['text', 'payments'] as const;
const source = z.enum(PAYMENT_SOURCES).default('text');

export const FEATURE_ICONS = ['message', 'banknote', 'truck', 'phone', 'store', 'globe', 'check'] as const;
export const HIGHLIGHT_VISUALS = ['cod-whatsapp', 'order-flow', 'mobile-store', 'none'] as const;
export const INTEGRATION_STATUSES = ['live', 'coming_soon'] as const;

const list = <T extends z.ZodType>(item: T, max: number) => z.array(item).max(max, 'At most ' + max + ' rows.').default([]);

// ------------------------------------------------------------------------------------------------------------------------------ the sections

const settingsSchema = z
  .object({
    brandName: line(60).default(''),
    tagline: text(120).default({ en: '', ur: '' }),
    logo: image.default(null),
    supportEmail: z.string().trim().max(120).refine((v) => v === '' || /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v), 'Enter a valid email address.').default(''),
    whatsappNumber: z.string().trim().max(20).refine((v) => v === '' || /^\+?[0-9]{8,15}$/.test(v), 'Digits only, with the country code, for example 923001234567.').default(''),
    supportHours: text(120).default({ en: '', ur: '' }),
    social: list(z.object({ label: line(40), url: httpsUrl }).strict(), 8),
  })
  .strict();

const heroSchema = z
  .object({
    badgeStrong: text(40).default({ en: '', ur: '' }),
    badgeDetail: text(60).default({ en: '', ur: '' }),
    headline: text(120).default({ en: '', ur: '' }),
    lead: text(240).default({ en: '', ur: '' }),
    primaryCta: text(30).default({ en: '', ur: '' }),
    secondaryCta: text(30).default({ en: '', ur: '' }),
    note: text(120).default({ en: '', ur: '' }),
    trustPoints: list(text(60), 4),
    /** Sprint 15 phase 4: a real picture for the first screen (for example a screenshot of a Markazify-owned demo store). Without one the site draws its own shapes. */
    screenshot: image.default(null),
    dashboardTitle: text(60).default({ en: '', ur: '' }),
    dashboardItems: list(z.object({ title: text(60), detail: text(100) }).strict(), 10),
    closingTitle: text(80).default({ en: '', ur: '' }),
    closingLead: text(200).default({ en: '', ur: '' }),
    closingCta: text(30).default({ en: '', ur: '' }),
    closingNote: text(120).default({ en: '', ur: '' }),
  })
  .strict();

const headingFields = {
  eyebrow: text(40).default({ en: '', ur: '' }),
  title: text(100).default({ en: '', ur: '' }),
  lead: text(240).default({ en: '', ur: '' }),
};

const highlightsSchema = z
  .object({
    ...headingFields,
    rows: list(
      z
        .object({
          eyebrow: text(40),
          title: text(100),
          description: text(500),
          bullets: list(text(160), 5),
          visual: z.enum(HIGHLIGHT_VISUALS).default('none'),
        })
        .strict(),
      6,
    ),
  })
  .strict();

const stepsSchema = z
  .object({
    ...headingFields,
    items: list(z.object({ title: text(60), description: text(240), descriptionFrom: source }).strict(), 6),
  })
  .strict();

const featuresSchema = z
  .object({
    metaDescription: text(200).default({ en: '', ur: '' }),
    ...headingFields,
    items: list(
      z
        .object({
          title: text(60),
          description: text(300),
          descriptionFrom: source,
          detail: text(100),
          icon: z.enum(FEATURE_ICONS).default('check'),
        })
        .strict(),
      12,
    ),
  })
  .strict();

const faqSchema = z
  .object({
    ...headingFields,
    contactLabel: text(40).default({ en: '', ur: '' }),
    items: list(z.object({ question: text(140), answer: text(800), answerFrom: source }).strict(), 20),
  })
  .strict();

const supportSchema = z
  .object({
    ...headingFields,
    cards: list(z.object({ title: text(60), description: text(240) }).strict(), 4),
    buttonLabel: text(30).default({ en: '', ur: '' }),
    contactMetaDescription: text(200).default({ en: '', ur: '' }),
    contactTitle: text(60).default({ en: '', ur: '' }),
    contactLead: text(240).default({ en: '', ur: '' }),
  })
  .strict();

const aboutSchema = z
  .object({
    metaDescription: text(200).default({ en: '', ur: '' }),
    title: text(60).default({ en: '', ur: '' }),
    lead: text(240).default({ en: '', ur: '' }),
    paragraphs: list(text(600), 8),
  })
  .strict();

const footerSchema = z
  .object({
    groups: list(z.object({ title: text(40), links: list(z.object({ label: text(40), href: siteLink }).strict(), 8) }).strict(), 6),
    rightsText: text(80).default({ en: '', ur: '' }),
  })
  .strict();

const testimonialsSchema = z
  .object({
    ...headingFields,
    items: list(
      z
        .object({
          name: line(60),
          role: text(80).default({ en: '', ur: '' }),
          quote: text(400),
          /** The person agreed to have this shown. Publishing needs it true on every item. */
          consent: z.boolean().default(false),
          photo: image.default(null),
        })
        .strict(),
      12,
    ),
  })
  .strict();

const integrationsSchema = z
  .object({
    ...headingFields,
    items: list(z.object({ name: line(60), status: z.enum(INTEGRATION_STATUSES).default('live'), note: text(140).default({ en: '', ur: '' }) }).strict(), 20),
  })
  .strict();

const themesSchema = z
  .object({
    metaDescription: text(200).default({ en: '', ur: '' }),
    ...headingFields,
    pageTitle: text(100).default({ en: '', ur: '' }),
    pageLead: text(240).default({ en: '', ur: '' }),
    exampleLabel: text(30).default({ en: '', ur: '' }),
    items: list(z.object({ slug: z.string().trim().max(60), image: image.default(null) }).strict(), 12),
  })
  .strict();

const legalSchema = z
  .object({
    title: text(80).default({ en: '', ur: '' }),
    body: text(60000).default({ en: '', ur: '' }),
    effectiveDate: z.string().trim().refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use a date like 2026-12-01.').default(''),
    version: line(20).default(''),
  })
  .strict();

export const SITE_CONTENT_SCHEMAS = {
  settings: settingsSchema,
  hero: heroSchema,
  highlights: highlightsSchema,
  steps: stepsSchema,
  features: featuresSchema,
  faq: faqSchema,
  support: supportSchema,
  about: aboutSchema,
  footer: footerSchema,
  testimonials: testimonialsSchema,
  integrations: integrationsSchema,
  themes: themesSchema,
  'legal-privacy': legalSchema,
  'legal-terms': legalSchema,
  'legal-refunds': legalSchema,
  'legal-cookies': legalSchema,
} as const satisfies Record<SiteSectionKey, z.ZodType>;

export type SiteContentOf<K extends SiteSectionKey> = z.output<(typeof SITE_CONTENT_SCHEMAS)[K]>;
export type SiteSettingsContent = SiteContentOf<'settings'>;
export type SiteHeroContent = SiteContentOf<'hero'>;
export type SiteHighlightsContent = SiteContentOf<'highlights'>;
export type SiteStepsContent = SiteContentOf<'steps'>;
export type SiteFeaturesContent = SiteContentOf<'features'>;
export type SiteFaqContent = SiteContentOf<'faq'>;
export type SiteSupportContent = SiteContentOf<'support'>;
export type SiteAboutContent = SiteContentOf<'about'>;
export type SiteFooterContent = SiteContentOf<'footer'>;
export type SiteTestimonialsContent = SiteContentOf<'testimonials'>;
export type SiteIntegrationsContent = SiteContentOf<'integrations'>;
export type SiteThemesContent = SiteContentOf<'themes'>;
export type SiteLegalContent = SiteContentOf<'legal-privacy'>;

export interface SiteContentIssue {
  path: string;
  message: string;
}

/** Checks the SHAPE of a section (lengths, plain text, https, strict fields). A draft may be unfinished: required text is checked at publish. */
export function parseSiteContent(key: SiteSectionKey, raw: unknown): { ok: true; content: Record<string, unknown> } | { ok: false; issues: SiteContentIssue[] } {
  const parsed = SITE_CONTENT_SCHEMAS[key].safeParse(raw);
  if (parsed.success) return { ok: true, content: parsed.data as Record<string, unknown> };
  return { ok: false, issues: parsed.error.issues.map((issue) => ({ path: issue.path.map(String).join('.') || 'content', message: issue.message })) };
}

// ------------------------------------------------------------------------------------------------------------------------------ publish checks

/** Paths that must hold English text before a section can be published. "*" stands for every row. */
const REQUIRED: Readonly<Record<SiteSectionKey, readonly string[]>> = {
  settings: ['brandName'],
  hero: ['headline.en', 'lead.en', 'primaryCta.en', 'dashboardItems.*.title.en', 'dashboardItems.*.detail.en', 'trustPoints.*.en'],
  highlights: ['title.en', 'rows.*.title.en', 'rows.*.description.en', 'rows.*.bullets.*.en'],
  steps: ['title.en', 'items.*.title.en', 'items.*.description.en'],
  features: ['title.en', 'lead.en', 'items.*.title.en', 'items.*.description.en', 'items.*.detail.en'],
  faq: ['title.en', 'items.*.question.en', 'items.*.answer.en'],
  support: ['title.en', 'cards.*.title.en', 'cards.*.description.en'],
  about: ['title.en', 'lead.en'],
  footer: ['groups.*.title.en', 'groups.*.links.*.label.en', 'groups.*.links.*.href'],
  testimonials: ['items.*.name', 'items.*.quote.en'],
  integrations: ['items.*.name'],
  themes: ['items.*.slug'],
  'legal-privacy': ['title.en', 'body.en', 'effectiveDate', 'version'],
  'legal-terms': ['title.en', 'body.en', 'effectiveDate', 'version'],
  'legal-refunds': ['title.en', 'body.en', 'effectiveDate', 'version'],
  'legal-cookies': ['title.en', 'body.en', 'effectiveDate', 'version'],
};

/** Row texts that may stay empty when the row takes its text from the platform's payment wording. */
const FROM_PAYMENTS_SKIP: Readonly<Record<string, string>> = { 'items.*.description.en': 'descriptionFrom', 'items.*.answer.en': 'answerFrom' };

type Walk = { path: string; value: unknown };

/** Every value a pattern like "items.*.title.en" names, with its real path. */
function expand(node: unknown, parts: string[], trail: string[] = []): Walk[] {
  if (parts.length === 0) return [{ path: trail.join('.'), value: node }];
  const [head, ...rest] = parts;
  if (head === '*') {
    if (!Array.isArray(node)) return [];
    return node.flatMap((item, index) => expand(item, rest, [...trail, String(index)]));
  }
  if (typeof node !== 'object' || node === null) return parts.includes('*') ? [] : [{ path: [...trail, ...parts].join('.'), value: undefined }];
  return expand((node as Record<string, unknown>)[head!], rest, [...trail, head!]);
}

/** Every string in a value, with its path, except the fields that hold addresses, ids and codes (they are checked on their own). */
const NOT_PROSE = new Set(['url', 'href', 'publicId', 'slug', 'icon', 'visual', 'status', 'descriptionFrom', 'answerFrom', 'effectiveDate', 'version', 'whatsappNumber', 'supportEmail']);
function strings(node: unknown, trail: string[] = [], out: Array<{ path: string; value: string }> = []): Array<{ path: string; value: string }> {
  if (typeof node === 'string') out.push({ path: trail.join('.'), value: node });
  else if (Array.isArray(node)) node.forEach((item, index) => strings(item, [...trail, String(index)], out));
  else if (typeof node === 'object' && node !== null) {
    for (const [name, value] of Object.entries(node)) if (!NOT_PROSE.has(name)) strings(value, [...trail, name], out);
  }
  return out;
}

export interface PublishOptions {
  /** Hosts a picture may come from (the upload's own host, plus any the operator added). */
  imageHosts: readonly string[];
  /** The slugs of the themes a seller can choose. */
  themeSlugs: readonly string[];
}

export const BANNED_CLAIM_MESSAGE = (match: string, why: string): string => 'This text says something Markazify does not do ("' + match + '"): ' + why + '. Remove it to publish.';

/**
 * Everything that must hold before a section can go live. Returns the problems, each with the field it belongs to; none means it may be published.
 *   - the English text the section cannot do without is there (a row that takes its text from the payment wording may leave it empty)
 *   - no text makes a banned claim (the same rules as pnpm check:claims). "Coming soon" is only the status of an integrations row, never typed text; an
 *     integrations row that is coming_soon may name a roadmap wallet or courier (it promises nothing), a live one may not
 *   - every picture has an https address on an allowed host and alt text
 *   - every testimonial has consent; a legal document has a body; theme slugs are real themes, each once; footer links are valid
 */
export function publishIssues(key: SiteSectionKey, content: unknown, options: PublishOptions): SiteContentIssue[] {
  const issues: SiteContentIssue[] = [];
  const root = (typeof content === 'object' && content !== null ? content : {}) as Record<string, unknown>;

  for (const pattern of REQUIRED[key]) {
    for (const found of expand(root, pattern.split('.'))) {
      if (typeof found.value === 'string' && found.value.trim() !== '') continue;
      const skipBy = FROM_PAYMENTS_SKIP[pattern.replace(/\.\d+\./g, '.*.')];
      if (skipBy !== undefined) {
        const rowPath = found.path.split('.').slice(0, -2);
        const row = rowPath.reduce<unknown>((node, part) => (typeof node === 'object' && node !== null ? (node as Record<string, unknown>)[part] : undefined), root) as Record<string, unknown> | undefined;
        if (row?.[skipBy] === 'payments') continue;
      }
      issues.push({ path: found.path, message: 'Required before publishing.' });
    }
  }
  // A list that is the whole point of the section (testimonials, integrations and themes may be empty: the site hides them).
  const MAIN_LIST: Partial<Record<SiteSectionKey, string>> = { steps: 'items', features: 'items', faq: 'items', highlights: 'rows', footer: 'groups' };
  const mainList = MAIN_LIST[key];
  if (mainList !== undefined) {
    const value = root[mainList];
    if (Array.isArray(value) && value.length === 0) issues.push({ path: mainList, message: 'Add at least one row, or leave the section unpublished to hide it.' });
  }
  // The payment wording is ONE sentence of the platform's, so only one row of a section may take it.
  if (key === 'steps' || key === 'features' || key === 'faq') {
    const rows = (root.items as Array<Record<string, unknown>> | undefined) ?? [];
    const fromPayments = rows.map((row, i) => ({ row, i })).filter(({ row }) => row.descriptionFrom === 'payments' || row.answerFrom === 'payments');
    if (fromPayments.length > 1) for (const { i } of fromPayments.slice(1)) issues.push({ path: 'items.' + i, message: 'Only one row of this section can use the platform payment wording.' });
  }

  // The same words the source guard bans.
  for (const piece of strings(root)) {
    if (piece.value.trim() === '') continue;
    let skip: string[] = [];
    if (key === 'integrations') {
      const row = piece.path.match(/^items\.(\d+)\./);
      const item = row === null ? undefined : (root.items as Array<Record<string, unknown>> | undefined)?.[Number(row[1])];
      if (item?.status === 'coming_soon') skip = ['wallet-names', 'courier-names'];
    }
    for (const hit of findClaims(piece.value, skip)) issues.push({ path: piece.path, message: BANNED_CLAIM_MESSAGE(hit.match, hit.why) });
  }

  // Pictures: every { url, alt }.
  const checkImage = (path: string, value: unknown): void => {
    if (value === null || value === undefined) return;
    const pic = value as { url?: string; alt?: { en?: string } };
    if (typeof pic.url !== 'string' || pic.url === '') {
      issues.push({ path: path + '.url', message: 'Upload a picture, or remove it.' });
      return;
    }
    let host = '';
    try {
      host = new URL(pic.url).hostname;
    } catch {
      /* flagged below */
    }
    if (!isHttpsUrl(pic.url) || !options.imageHosts.includes(host)) issues.push({ path: path + '.url', message: 'The picture must be uploaded here (an https address on the image store).' });
    if (typeof pic.alt?.en !== 'string' || pic.alt.en.trim() === '') issues.push({ path: path + '.alt.en', message: 'Alt text is required for every picture.' });
  };
  if (key === 'settings') checkImage('logo', root.logo);
  if (key === 'hero') checkImage('screenshot', root.screenshot);
  if (key === 'testimonials') (root.items as unknown[] | undefined)?.forEach((item, i) => checkImage('items.' + i + '.photo', (item as Record<string, unknown>).photo));
  if (key === 'themes') (root.items as unknown[] | undefined)?.forEach((item, i) => checkImage('items.' + i + '.image', (item as Record<string, unknown>).image));

  if (key === 'testimonials') {
    (root.items as Array<Record<string, unknown>> | undefined)?.forEach((item, i) => {
      if (item.consent !== true) issues.push({ path: 'items.' + i + '.consent', message: 'Tick the box: this person agreed to be quoted.' });
    });
  }
  if (key === 'themes') {
    const seen = new Set<string>();
    (root.items as Array<Record<string, unknown>> | undefined)?.forEach((item, i) => {
      const slug = String(item.slug ?? '');
      if (slug !== '' && !options.themeSlugs.includes(slug)) issues.push({ path: 'items.' + i + '.slug', message: 'That is not a theme a seller can choose.' });
      if (seen.has(slug)) issues.push({ path: 'items.' + i + '.slug', message: 'This theme is already in the list.' });
      seen.add(slug);
    });
  }
  if (key === 'settings') {
    (root.social as Array<Record<string, unknown>> | undefined)?.forEach((item, i) => {
      if (typeof item.url !== 'string' || item.url === '') issues.push({ path: 'social.' + i + '.url', message: 'Required before publishing.' });
    });
  }
  if (key === 'footer') {
    (root.groups as Array<{ links?: Array<{ href?: string }> }> | undefined)?.forEach((group, g) =>
      group.links?.forEach((link, l) => {
        if (typeof link.href === 'string' && link.href !== '' && !SITE_LINK_PATTERN.test(link.href) && !isHttpsUrl(link.href)) issues.push({ path: 'groups.' + g + '.links.' + l + '.href', message: 'Use a path on the site or a full https:// address.' });
      }),
    );
  }
  // De-duplicate (a text can break two rules).
  const unique = new Map<string, SiteContentIssue>();
  for (const issue of issues) unique.set(issue.path + '|' + issue.message, issue);
  return [...unique.values()];
}

// ------------------------------------------------------------------------------------------------------------------------------ states and views

export const SITE_SECTION_STATES = ['not_set', 'draft_changes', 'published'] as const;
export type SiteSectionState = (typeof SITE_SECTION_STATES)[number];

/** The same content, whatever the key order (so a draft equal to the published copy is not "changed"). */
export function sameContent(a: unknown, b: unknown): boolean {
  const norm = (value: unknown): string => {
    if (Array.isArray(value)) return '[' + value.map(norm).join(',') + ']';
    if (value !== null && typeof value === 'object') {
      return '{' + Object.keys(value as object).sort().map((k) => JSON.stringify(k) + ':' + norm((value as Record<string, unknown>)[k])).join(',') + '}';
    }
    return JSON.stringify(value === undefined ? null : value);
  };
  return norm(a) === norm(b);
}

export function sectionState(draft: unknown, published: unknown): SiteSectionState {
  const hasDraft = draft !== null && draft !== undefined;
  const hasPublished = published !== null && published !== undefined;
  if (!hasDraft && !hasPublished) return 'not_set';
  if (hasDraft && !(hasPublished && sameContent(draft, published))) return 'draft_changes';
  return 'published';
}

export const STATE_LABELS: Readonly<Record<SiteSectionState, string>> = { not_set: 'Not set', draft_changes: 'Draft changes', published: 'Published' };

/** What the public route answers: only sections that are published, only their published content. No draft, no editor, no history. */
export const publicSiteContentSchema = z.object({
  sections: z.record(z.string(), z.unknown()),
  publishedAt: z.record(z.string(), z.string().nullable()).default({}),
});
export type PublicSiteContent = { sections: Partial<Record<SiteSectionKey, unknown>>; publishedAt: Partial<Record<SiteSectionKey, string | null>> };

/** A response body from the public route, checked: unknown keys dropped, every section parsed with its own schema, a section that does not parse is left out. */
export function readPublicSiteContent(raw: unknown): PublicSiteContent {
  const out: PublicSiteContent = { sections: {}, publishedAt: {} };
  const body = (typeof raw === 'object' && raw !== null ? raw : {}) as { sections?: unknown; publishedAt?: unknown };
  const sections = (typeof body.sections === 'object' && body.sections !== null ? body.sections : {}) as Record<string, unknown>;
  const stamps = (typeof body.publishedAt === 'object' && body.publishedAt !== null ? body.publishedAt : {}) as Record<string, unknown>;
  for (const key of SITE_SECTION_KEYS) {
    if (sections[key] === undefined || sections[key] === null) continue;
    const parsed = SITE_CONTENT_SCHEMAS[key].safeParse(sections[key]);
    if (!parsed.success) continue;
    out.sections[key] = parsed.data;
    out.publishedAt[key] = typeof stamps[key] === 'string' ? (stamps[key] as string) : null;
  }
  return out;
}

/** The revalidation tag of one section (the storefront tags its read with every section's tag, a publish drops the one it changed). */
export const siteContentTag = (key: SiteSectionKey): string => 'site-content:' + key;
export const SITE_CONTENT_TAG = 'site-content';

// ------------------------------------------------------------------------------------------------------------------------------ admin wire shapes

export const siteSaveRequestSchema = z
  .object({
    /** The revision the editor loaded; the write applies only while it is still the stored one (409 otherwise). */
    revision: z.number().int().min(0),
    content: z.unknown(),
  })
  .strict();

export const siteRestoreRequestSchema = z.object({ revision: z.number().int().min(0), version: z.number().int().min(1) }).strict();
export const siteRevisionRequestSchema = z.object({ revision: z.number().int().min(0) }).strict();

/** The summary a list row carries. */
export interface SiteSectionSummary {
  key: SiteSectionKey;
  label: string;
  description: string;
  group: string;
  state: SiteSectionState;
  revision: number;
  publishedVersion: number;
  updatedAt: string | null;
  updatedBy: string | null;
  publishedAt: string | null;
  publishedBy: string | null;
  canWrite: boolean;
  canPublish: boolean;
}
