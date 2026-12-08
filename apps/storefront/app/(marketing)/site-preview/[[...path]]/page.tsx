import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AboutBody } from "@/components/marketing/pages/about-body";
import { ContactBody } from "@/components/marketing/pages/contact-body";
import { FeaturesBody } from "@/components/marketing/pages/features-body";
import { HomeBody } from "@/components/marketing/pages/home-body";
import { LegalBody } from "@/components/marketing/pages/legal-body";
import { PricingBody } from "@/components/marketing/pages/pricing-body";
import { ThemesBody } from "@/components/marketing/pages/themes-body";
import { SITE_PREVIEW_TOKEN_HEADER, loadPreviewSiteContentOnce } from "@/lib/site-content";
import type { LegalKey } from "@/lib/site-view";

export const dynamic = "force-dynamic";

const LEGAL: Record<string, LegalKey> = { privacy: "legal-privacy", terms: "legal-terms", refunds: "legal-refunds", cookies: "legal-cookies" };

/** /site-preview/<page>: the real marketing page, drawn from the DRAFT content. The same bodies as the live pages, so what you preview is what you publish. */
export default async function SitePreviewPage({ params }: { params: Promise<{ path?: string[] }> }) {
  const token = (await headers()).get(SITE_PREVIEW_TOKEN_HEADER);
  const site = token === null ? null : await loadPreviewSiteContentOnce(token);
  if (site === null) notFound();
  const path = (await params).path ?? [];
  const [first, second] = path;
  if (path.length === 0) return <HomeBody site={site} />;
  if (path.length === 1 && first === "features") return <FeaturesBody site={site} />;
  if (path.length === 1 && first === "about") return <AboutBody site={site} />;
  if (path.length === 1 && first === "contact") return <ContactBody site={site} />;
  if (path.length === 1 && first === "pricing") return <PricingBody site={site} />;
  if (path.length === 1 && first === "themes") return <ThemesBody site={site} />;
  if (path.length === 2 && first === "legal" && second !== undefined && LEGAL[second] !== undefined) return <LegalBody site={site} docKey={LEGAL[second]!} />;
  notFound();
}
