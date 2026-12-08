import type { Metadata } from "next";
import { AboutBody } from "@/components/marketing/pages/about-body";
import { BRAND } from "@/lib/brand";
import { loadSiteContent } from "@/lib/site-content";
import { isLinkLive, shareImage, words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const site = await loadSiteContent();
  const metadata = buildPageMetadata({ title: "About", description: words(site.section("about")?.metaDescription), path: "/about", image: shareImage(site, BRAND.name) });
  // An unpublished page says so; search engines are told not to keep that.
  if (!isLinkLive(site, "/about")) metadata.robots = { index: false };
  return metadata;
}

export default async function AboutPage() {
  return <AboutBody site={await loadSiteContent()} />;
}
