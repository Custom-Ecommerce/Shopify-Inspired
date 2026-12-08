/**
 * Sprint 15 phase 3: what each part of the marketing site shows, worked out from the site content. Pure (no I/O, no "@/" imports) so it is tested on its own
 * (apps/seller/backend/test/site-content-storefront.test.ts). Every builder answers null when the part has nothing to show, and the component then renders NOTHING:
 * no heading, no frame, no separator. That is the rule "an empty section hides itself", in one place.
 *
 * Text is English: Urdu is stored and served (the admin writes it) and is not shown yet, because the site has no language switch. Payment wording is never read from
 * the content: a row marked descriptionFrom / answerFrom = "payments" takes the sentence from lib/marketing-payments.ts, which follows the platform's card switch.
 */
import type { SiteContentOf, SiteSectionKey } from "@markaz/contracts/site-content";
import type { MarketingPaymentCopy } from "./marketing-payments";
import type { SiteView } from "./site-content-chain";

type Text = { en: string; ur: string };

/** The words of a bilingual text: English, or Urdu when English is empty. Always trimmed. */
export function words(value: Text | null | undefined): string {
  if (value === null || value === undefined) return "";
  return value.en.trim() !== "" ? value.en.trim() : value.ur.trim();
}

const filled = (value: string): boolean => value.trim() !== "";

export interface Heading {
  eyebrow: string;
  title: string;
  lead: string;
}

function heading(source: { eyebrow: Text; title: Text; lead: Text }): Heading {
  return { eyebrow: words(source.eyebrow), title: words(source.title), lead: words(source.lead) };
}

export interface Picture {
  url: string;
  alt: string;
}

/** A picture only when it has an address AND alt text: a picture that cannot be described is not shown. */
export function picture(value: { url: string; alt: Text } | null | undefined): Picture | null {
  if (value === null || value === undefined || !filled(value.url)) return null;
  const alt = words(value.alt);
  return alt === "" ? null : { url: value.url, alt };
}

// ------------------------------------------------------------------------------------------------------------------------------ links

/** The blocks of the home page a link can point at, and the section each one needs. */
const HOME_ANCHORS: Readonly<Record<string, SiteSectionKey>> = {
  "how-it-works": "steps",
  features: "highlights",
  themes: "themes",
  testimonials: "testimonials",
  integrations: "integrations",
  support: "support",
  faq: "faq",
};

/** Whether a section has anything to show. Only the sections a link can lead to are listed. */
function hasContent(site: SiteView, key: SiteSectionKey): boolean {
  if (site.section(key) === null) return false;
  if (key === "highlights") return highlightsModel(site) !== null;
  if (key === "steps") return (site.section("steps")?.items ?? []).some((item) => filled(words(item.title)));
  if (key === "faq") return (site.section("faq")?.items ?? []).some((item) => filled(words(item.question)));
  if (key === "support") return supportModel(site) !== null;
  if (key === "testimonials") return testimonialsModel(site) !== null;
  if (key === "integrations") return integrationsModel(site) !== null;
  if (key === "features") return filled(words(site.section("features")?.title));
  if (key === "about") return aboutModel(site) !== null;
  if (key === "themes") {
    const themes = site.section("themes");
    return themes !== null && themes.items.length > 0 && filled(words(themes.pageTitle));
  }
  return true;
}

/**
 * Whether an address on this site leads somewhere: the one rule for the header, the footer, the buttons and the sitemap, so no link ever points at a part that is
 * hidden. An address this list does not know (an outside address, /pricing, /contact) is live: those do not depend on the content.
 */
export function isLinkLive(site: SiteView, href: string): boolean {
  if (!href.startsWith("/")) return true;
  const [rawPath, anchor] = href.split("#");
  const path = (rawPath ?? "").split("?")[0]!.replace(/\/+$/, "") || "/";
  if (path === "/") {
    const needed = anchor === undefined ? undefined : HOME_ANCHORS[anchor];
    return needed === undefined ? true : hasContent(site, needed);
  }
  if (path === "/features") return hasContent(site, "features");
  if (path === "/about") return hasContent(site, "about");
  if (path === "/themes" || path.startsWith("/themes/")) return hasContent(site, "themes");
  const legal = LEGAL_KEYS.find((key) => LEGAL_ROUTE[key] === path);
  return legal === undefined ? true : legalModel(site, legal) !== null;
}

/** The picture to put on a shared link: the hero picture, else the logo. Never a made-up one; none means the card has no picture. */
export function shareImage(site: SiteView, fallbackBrand: string): Picture | null {
  const hero = site.section("hero");
  return picture(hero?.screenshot) ?? settingsModel(site, fallbackBrand).logo;
}

// ------------------------------------------------------------------------------------------------------------------------------ settings, footer, legal

export interface SiteSettings {
  brandName: string;
  tagline: string;
  logo: Picture | null;
  email: string;
  /** Digits only, with the country code. */
  whatsapp: string;
  hours: string;
  social: Array<{ label: string; url: string }>;
}

/** The settings, whatever is missing: an empty field is simply empty and the part that would show it is left out. */
export function settingsModel(site: SiteView, fallbackBrand: string): SiteSettings {
  const settings = site.section("settings");
  return {
    brandName: settings !== null && filled(settings.brandName) ? settings.brandName.trim() : fallbackBrand,
    tagline: settings === null ? "" : words(settings.tagline),
    logo: settings === null ? null : picture(settings.logo),
    email: settings === null ? "" : settings.supportEmail.trim(),
    whatsapp: settings === null ? "" : settings.whatsappNumber.replace(/^\+/, "").trim(),
    hours: settings === null ? "" : words(settings.supportHours),
    social: settings === null ? [] : settings.social.filter((link) => filled(link.label) && filled(link.url)).map((link) => ({ label: link.label.trim(), url: link.url.trim() })),
  };
}

export const LEGAL_KEYS = ["legal-privacy", "legal-terms", "legal-refunds", "legal-cookies"] as const;
export type LegalKey = (typeof LEGAL_KEYS)[number];
export const LEGAL_ROUTE: Readonly<Record<LegalKey, string>> = {
  "legal-privacy": "/legal/privacy",
  "legal-terms": "/legal/terms",
  "legal-refunds": "/legal/refunds",
  "legal-cookies": "/legal/cookies",
};

export interface FooterModel {
  columns: Array<{ title: string; links: Array<{ label: string; href: string }>; whatsapp?: string; email?: string }>;
  /** The legal documents that are published, in the usual order. An unpublished one is not listed. */
  legal: Array<{ label: string; href: string }>;
  rights: string;
  social: Array<{ label: string; url: string }>;
}

/** The footer: the link groups (only links that lead somewhere), plus the contact lines of the settings (under a group named Support, else a group of their own), and the published legal pages. */
export function footerModel(site: SiteView, fallbackBrand: string): FooterModel {
  const footer = site.section("footer");
  const settings = settingsModel(site, fallbackBrand);
  const columns: FooterModel["columns"] = (footer?.groups ?? [])
    .map((group) => ({
      title: words(group.title),
      // A link to a part that is hidden (a block of the home page, an unpublished page) goes with it: no link to nothing.
      links: group.links
        .map((link) => ({ label: words(link.label), href: link.href.trim() }))
        .filter((link) => filled(link.label) && filled(link.href) && isLinkLive(site, link.href)),
    }))
    .filter((group) => filled(group.title) && group.links.length > 0);
  if (filled(settings.whatsapp) || filled(settings.email)) {
    const support = columns.find((column) => column.title.toLowerCase() === "support");
    const contact = { whatsapp: settings.whatsapp, email: settings.email };
    if (support !== undefined) Object.assign(support, contact);
    else columns.push({ title: "Contact", links: [], ...contact });
  }
  const legal = LEGAL_KEYS.flatMap((key) => {
    const doc = site.section(key);
    return doc !== null && filled(words(doc.body)) ? [{ label: words(doc.title) || key, href: LEGAL_ROUTE[key] }] : [];
  });
  return { columns, legal, rights: footer === null ? "" : words(footer.rightsText), social: settings.social };
}

export interface LegalModel {
  title: string;
  body: string;
  effectiveDate: string;
  version: string;
}

/** A published legal document, or null: the page then says plainly that it is not published yet (it never shows text the owner did not publish). */
export function legalModel(site: SiteView, key: LegalKey): LegalModel | null {
  const doc = site.section(key);
  if (doc === null || !filled(words(doc.body)) || !filled(words(doc.title))) return null;
  return { title: words(doc.title), body: words(doc.body), effectiveDate: doc.effectiveDate, version: doc.version };
}

export type LegalBlock = { kind: "heading"; text: string } | { kind: "paragraph"; text: string };

/** The body as blocks: a blank line starts a paragraph, a line that begins with "## " is a heading. Plain text only: nothing here is ever markup. */
export function legalBlocks(body: string): LegalBlock[] {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk !== "")
    .map((chunk) => (chunk.startsWith("## ") ? { kind: "heading" as const, text: chunk.slice(3).trim() } : { kind: "paragraph" as const, text: chunk }));
}

// ------------------------------------------------------------------------------------------------------------------------------ the home page and the pages

export interface HeroModel {
  badge: { strong: string; detail: string } | null;
  headline: string;
  lead: string;
  primaryCta: string;
  secondaryCta: string;
  note: string;
  trustPoints: string[];
  /** The real picture the owner uploaded (with alt text), or null: the page then draws its own shapes. */
  screenshot: Picture | null;
  dashboard: { title: string; items: Array<{ title: string; detail: string }> } | null;
}

export function heroModel(site: SiteView): HeroModel | null {
  const hero = site.section("hero");
  if (hero === null || !filled(words(hero.headline))) return null;
  const items = hero.dashboardItems.map((item) => ({ title: words(item.title), detail: words(item.detail) })).filter((item) => filled(item.title));
  return {
    badge: filled(words(hero.badgeStrong)) || filled(words(hero.badgeDetail)) ? { strong: words(hero.badgeStrong), detail: words(hero.badgeDetail) } : null,
    headline: words(hero.headline),
    lead: words(hero.lead),
    primaryCta: words(hero.primaryCta),
    secondaryCta: words(hero.secondaryCta),
    note: words(hero.note),
    trustPoints: hero.trustPoints.map(words).filter(filled),
    screenshot: picture(hero.screenshot),
    dashboard: items.length > 0 ? { title: words(hero.dashboardTitle), items } : null,
  };
}

export interface ClosingModel {
  title: string;
  lead: string;
  cta: string;
  note: string;
}

/** The call to action at the foot of the pages. It belongs to the hero section: unpublish that and this goes too. */
export function closingModel(site: SiteView): ClosingModel | null {
  const hero = site.section("hero");
  if (hero === null || !filled(words(hero.closingTitle))) return null;
  return { title: words(hero.closingTitle), lead: words(hero.closingLead), cta: words(hero.closingCta), note: words(hero.closingNote) };
}

export interface HighlightRow {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  visual: SiteContentOf<"highlights">["rows"][number]["visual"];
}

export function highlightsModel(site: SiteView): { heading: Heading; rows: HighlightRow[] } | null {
  const section = site.section("highlights");
  if (section === null) return null;
  const rows = section.rows
    .map((row, index) => ({ id: "row-" + (index + 1), eyebrow: words(row.eyebrow), title: words(row.title), description: words(row.description), bullets: row.bullets.map(words).filter(filled), visual: row.visual }))
    .filter((row) => filled(row.title));
  return rows.length === 0 ? null : { heading: heading(section), rows };
}

export function stepsModel(site: SiteView, payments: MarketingPaymentCopy): { heading: Heading; items: Array<{ title: string; description: string }> } | null {
  const section = site.section("steps");
  if (section === null) return null;
  const items = section.items
    .map((item) => ({ title: words(item.title), description: item.descriptionFrom === "payments" ? payments.stepReceiveOrdersDescription : words(item.description) }))
    .filter((item) => filled(item.title));
  return items.length === 0 ? null : { heading: heading(section), items };
}

export type FeatureIcon = SiteContentOf<"features">["items"][number]["icon"];

export interface FeaturesModel {
  metaDescription: string;
  heading: Heading;
  items: Array<{ id: string; title: string; description: string; detail: string; icon: FeatureIcon }>;
}

export function featuresModel(site: SiteView, payments: MarketingPaymentCopy): FeaturesModel | null {
  const section = site.section("features");
  if (section === null || !filled(words(section.title))) return null;
  const items = section.items
    .map((item, index) => ({
      id: "feature-" + (index + 1),
      title: words(item.title),
      description: item.descriptionFrom === "payments" ? payments.featurePaymentsDescription : words(item.description),
      detail: words(item.detail),
      icon: item.icon,
    }))
    .filter((item) => filled(item.title));
  return { metaDescription: words(section.metaDescription), heading: heading(section), items };
}

export function faqModel(site: SiteView, payments: MarketingPaymentCopy): { heading: Heading; contactLabel: string; items: Array<{ id: string; question: string; answer: string }> } | null {
  const section = site.section("faq");
  if (section === null) return null;
  const items = section.items
    .map((item, index) => ({ id: "item-" + (index + 1), question: words(item.question), answer: item.answerFrom === "payments" ? payments.faqCashOnDeliveryAnswer : words(item.answer) }))
    .filter((item) => filled(item.question) && filled(item.answer));
  return items.length === 0 ? null : { heading: heading(section), contactLabel: words(section.contactLabel), items };
}

export function supportModel(site: SiteView): { heading: Heading; cards: Array<{ id: string; title: string; description: string }>; buttonLabel: string } | null {
  const section = site.section("support");
  if (section === null) return null;
  const cards = section.cards.map((card, index) => ({ id: "card-" + (index + 1), title: words(card.title), description: words(card.description) })).filter((card) => filled(card.title));
  return cards.length === 0 ? null : { heading: heading(section), cards, buttonLabel: words(section.buttonLabel) };
}

export interface ContactModel {
  metaDescription: string;
  title: string;
  lead: string;
  email: string;
  whatsapp: string;
  hours: string;
}

/** The Contact page: its words come from the support section, its details from the settings. The form itself is the page's own and is always there. */
export function contactModel(site: SiteView, fallbackBrand: string): ContactModel {
  const support = site.section("support");
  const settings = settingsModel(site, fallbackBrand);
  return {
    metaDescription: support === null ? "" : words(support.contactMetaDescription),
    title: support === null ? "" : words(support.contactTitle),
    lead: support === null ? "" : words(support.contactLead),
    email: settings.email,
    whatsapp: settings.whatsapp,
    hours: settings.hours,
  };
}

export function aboutModel(site: SiteView): { metaDescription: string; title: string; lead: string; paragraphs: string[] } | null {
  const section = site.section("about");
  if (section === null || !filled(words(section.title))) return null;
  return { metaDescription: words(section.metaDescription), title: words(section.title), lead: words(section.lead), paragraphs: section.paragraphs.map(words).filter(filled) };
}

export interface TestimonialsModel {
  heading: Heading;
  items: Array<{ id: string; name: string; role: string; quote: string; photo: Picture | null }>;
}

/** Only a testimonial the person agreed to (consent) is ever shown, even if an older row without it got stored. Nothing at all: nothing rendered. */
export function testimonialsModel(site: SiteView): TestimonialsModel | null {
  const section = site.section("testimonials");
  if (section === null) return null;
  const items = section.items
    .filter((item) => item.consent === true && filled(item.name) && filled(words(item.quote)))
    .map((item, index) => ({ id: "testimonial-" + (index + 1), name: item.name.trim(), role: words(item.role), quote: words(item.quote), photo: picture(item.photo) }));
  return items.length === 0 ? null : { heading: heading(section), items };
}

export interface IntegrationsModel {
  heading: Heading;
  items: Array<{ id: string; name: string; note: string; comingSoon: boolean }>;
}

/** The only list that may say "Coming soon", and only for a row whose status is coming_soon. */
export function integrationsModel(site: SiteView): IntegrationsModel | null {
  const section = site.section("integrations");
  if (section === null) return null;
  const items = section.items.filter((item) => filled(item.name)).map((item, index) => ({ id: "integration-" + (index + 1), name: item.name.trim(), note: words(item.note), comingSoon: item.status === "coming_soon" }));
  return items.length === 0 ? null : { heading: heading(section), items };
}

export interface ThemeCardModel {
  id: string;
  name: string;
  /** The picture the admin uploaded for it, when there is one; without one the theme is shown by its name and description. */
  image: Picture | null;
}

export interface ThemesModel {
  metaDescription: string;
  /** The block on the home page. */
  home: Heading;
  /** The Themes page's own header. */
  page: { title: string; lead: string };
  exampleLabel: string;
  items: ThemeCardModel[];
}

/** The themes the section lists, in its order, that really exist in the platform's manifest (a slug that is gone is skipped, never shown). */
export function themesModel(site: SiteView, manifest: ReadonlyArray<{ slug: string; label: string }>): ThemesModel | null {
  const section = site.section("themes");
  if (section === null) return null;
  const items = section.items.flatMap((item) => {
    const entry = manifest.find((candidate) => candidate.slug === item.slug);
    return entry === undefined ? [] : [{ id: entry.slug, name: entry.label, image: picture(item.image) }];
  });
  if (items.length === 0) return null;
  return {
    metaDescription: words(section.metaDescription),
    home: heading(section),
    page: { title: words(section.pageTitle), lead: words(section.pageLead) },
    exampleLabel: words(section.exampleLabel),
    items,
  };
}

/** A key the home page needs, for a test that wants every part: which sections a page reads. */
export const HOME_SECTIONS: readonly SiteSectionKey[] = ["hero", "highlights", "steps", "themes", "support", "faq", "testimonials", "integrations"];
