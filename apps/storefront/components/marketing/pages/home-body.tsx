import { PremiumHero } from "@/components/marketing/hero/premium-hero";
import { PkValueRows } from "@/components/marketing/features/pk-value-rows";
import { DashboardList } from "@/components/marketing/features/dashboard-list";
import { HowItWorks } from "@/components/marketing/process/how-it-works";
import { ThemeShowcase } from "@/components/marketing/themes/theme-showcase";
import { IntegrationsSection } from "@/components/marketing/integrations/integrations-section";
import { PricingTeaser } from "@/components/marketing/pricing/pricing-teaser";
import { TestimonialsGrid } from "@/components/marketing/quote/testimonials-grid";
import { SupportSection } from "@/components/marketing/support/support-section";
import { FaqSection } from "@/components/marketing/faq/faq-section";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import type { SiteView } from "@/lib/site-content-chain";

/**
 * The home page, in the order a new seller asks: what is it, how do I start, what do I get, how will my shop look, what does it cost, my questions, start.
 * Every block but the plans reads its own section of the site content and draws nothing when that section has nothing published.
 */
export function HomeBody({ site }: { site: SiteView }) {
  return (
    <>
      <PremiumHero site={site} />
      <HowItWorks site={site} />
      <PkValueRows site={site} />
      <DashboardList site={site} />
      <ThemeShowcase site={site} />
      <IntegrationsSection site={site} />
      <PricingTeaser />
      <TestimonialsGrid site={site} />
      <FaqSection site={site} />
      <SupportSection site={site} />
      <ClosingCta site={site} />
    </>
  );
}
