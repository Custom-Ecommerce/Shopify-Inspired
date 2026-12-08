import type { Metadata } from "next";
import { HomeBody } from "@/components/marketing/pages/home-body";
import { BRAND } from "@/lib/brand";
import { loadCardCheckout } from "@/lib/platform-payments";
import { marketingPaymentCopy } from "@/lib/marketing-payments";
import { loadSiteContent } from "@/lib/site-content";
import { faqModel, heroModel, settingsModel, shareImage } from "@/lib/site-view";
import { SITE_URL, buildPageMetadata } from "@/lib/seo";
import { faqData, jsonLd, organizationData } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const site = await loadSiteContent();
  const settings = settingsModel(site, BRAND.name);
  return buildPageMetadata({
    absoluteTitle: settings.tagline ? `${settings.brandName}: ${settings.tagline}` : undefined,
    description: heroModel(site)?.lead,
    path: "/",
    image: shareImage(site, BRAND.name),
  });
}

export default async function MarketingPage() {
  const site = await loadSiteContent();
  // Structured data says only what is published: the organisation from the site settings, and the FAQ only while there is one.
  const faq = faqData(faqModel(site, marketingPaymentCopy(await loadCardCheckout()))?.items ?? null);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationData(settingsModel(site, BRAND.name), SITE_URL.toString())) }} />
      {faq ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faq) }} /> : null}
      <HomeBody site={site} />
    </>
  );
}
