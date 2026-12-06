import { PremiumHero } from "@/components/marketing/hero/premium-hero";
import { PkValueRows } from "@/components/marketing/features/pk-value-rows";
import { HowItWorks } from "@/components/marketing/process/how-it-works";
import { ThemeShowcase } from "@/components/marketing/themes/theme-showcase";
import { PricingSection } from "@/components/marketing/pricing/pricing-section";
import { SupportSection } from "@/components/marketing/support/support-section";
import { FaqSection } from "@/components/marketing/faq/faq-section";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Sell online in Pakistan",
  description:
    "Start an online store with Cash on Delivery. Pick a theme, add your products in PKR, confirm orders on WhatsApp and start taking orders.",
  path: "/",
});

export default function MarketingPage() {
  return (
    <>
      <PremiumHero />
      <PkValueRows />
      <HowItWorks />
      <ThemeShowcase />
      <PricingSection />
      <SupportSection />
      <FaqSection />
      <ClosingCta />
    </>
  );
}
