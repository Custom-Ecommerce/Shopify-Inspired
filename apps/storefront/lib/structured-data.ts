/**
 * Sprint 15 phase 4: structured data for search engines, made only from what is really published. Pure (no I/O, no "@/" imports), tested in
 * apps/seller/backend/test/marketing-redesign.test.ts. Nothing here is typed in: no rating, no review count, no price, no address.
 */
import type { SiteSettings } from "./site-view";

export function organizationData(settings: SiteSettings, siteUrl: string): Record<string, unknown> {
  const data: Record<string, unknown> = { "@context": "https://schema.org", "@type": "Organization", name: settings.brandName, url: siteUrl };
  if (settings.logo !== null) data.logo = settings.logo.url;
  if (settings.email !== "") data.email = settings.email;
  if (settings.social.length > 0) data.sameAs = settings.social.map((link) => link.url);
  return data;
}

/** The FAQ as search engines read it. No questions: null, and nothing is written into the page. */
export function faqData(items: ReadonlyArray<{ question: string; answer: string }> | null): Record<string, unknown> | null {
  if (items === null || items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
  };
}

/** JSON for a <script type="application/ld+json">: "<" is escaped so no text can close the script element. */
export function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
