import { PageHeader } from "@/components/marketing/layout/page-header";
import { PricingSection } from "@/components/marketing/pricing/pricing-section";
import { PlanComparison } from "@/components/marketing/pricing/plan-comparison";
import { FaqSection } from "@/components/marketing/faq/faq-section";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Pricing",
  description:
    "Simple pricing for Pakistani sellers, in PKR. See what each plan includes, from the number of products to a custom domain. Every plan has all themes.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Pricing"
        title="Simple pricing"
        lead="Every plan has all themes. The plans, prices and limits below are the ones in force today. Prices are in Pakistani rupees (PKR)."
      />
      <PricingSection withHeading={false} />
      <PlanComparison />
      <FaqSection />
      <ClosingCta />
    </>
  );
}
