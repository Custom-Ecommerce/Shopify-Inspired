import type { Metadata } from "next";
import { PricingBody } from "@/components/marketing/pages/pricing-body";
import { BRAND } from "@/lib/brand";
import { loadSiteContent } from "@/lib/site-content";
import { shareImage } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Pricing",
    description: "Simple pricing for Pakistani sellers, in PKR. See what each plan includes, from the number of products to a custom domain. Every plan has all themes.",
    path: "/pricing",
    image: shareImage(await loadSiteContent(), BRAND.name),
  });
}

export default async function PricingPage() {
  return <PricingBody site={await loadSiteContent()} />;
}
