import type { Metadata } from "next";
import { FeaturesBody } from "@/components/marketing/pages/features-body";
import { loadSiteContent } from "@/lib/site-content";
import { words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const section = (await loadSiteContent()).section("features");
  return buildPageMetadata({ title: "Features", description: words(section?.metaDescription), path: "/features" });
}

export default async function FeaturesPage() {
  return <FeaturesBody site={await loadSiteContent()} />;
}
