import { PricingBody } from "@/components/marketing/pages/pricing-body";
import { loadSiteContent } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Pricing",
  description: "Simple pricing for Pakistani sellers, in PKR. See what each plan includes, from the number of products to a custom domain. Every plan has all themes.",
  path: "/pricing",
});

export default async function PricingPage() {
  return <PricingBody site={await loadSiteContent()} />;
}
