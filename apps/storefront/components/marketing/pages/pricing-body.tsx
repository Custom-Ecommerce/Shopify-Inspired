import { PageHeader } from "@/components/marketing/layout/page-header";
import { PricingSection } from "@/components/marketing/pricing/pricing-section";
import { PlanComparison } from "@/components/marketing/pricing/plan-comparison";
import { FaqSection } from "@/components/marketing/faq/faq-section";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import type { SiteView } from "@/lib/site-content-chain";
import { isLinkLive } from "@/lib/site-view";

/** The Pricing page. The plans and prices are the real ones (the plans route), never typed content; the FAQ and the closing call to action are site content. */
export function PricingBody({ site }: { site: SiteView }) {
  return (
    <>
      <PageHeader title="Simple pricing" lead="Every plan has all themes. The plans, prices and limits below are the ones in force today. Prices are in Pakistani rupees (PKR)." />
      <PricingSection />
      <PlanComparison />
      <FaqSection site={site} />
      <ClosingCta site={site} secondary={isLinkLive(site, "/themes") ? "themes" : "pricing"} />
    </>
  );
}
