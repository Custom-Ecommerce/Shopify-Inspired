import type { Metadata } from "next";
import { FeaturesBody } from "@/components/marketing/pages/features-body";
import { BRAND } from "@/lib/brand";
import { loadSiteContent } from "@/lib/site-content";
import { isLinkLive, shareImage, words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const site = await loadSiteContent();
  const metadata = buildPageMetadata({ title: "Features", description: words(site.section("features")?.metaDescription), path: "/features", image: shareImage(site, BRAND.name) });
  // An unpublished page says so; search engines are told not to keep that.
  if (!isLinkLive(site, "/features")) metadata.robots = { index: false };
  return metadata;
}

export default async function FeaturesPage() {
  return <FeaturesBody site={await loadSiteContent()} />;
}
