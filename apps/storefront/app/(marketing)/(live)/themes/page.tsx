import type { Metadata } from "next";
import { ThemesBody } from "@/components/marketing/pages/themes-body";
import { BRAND } from "@/lib/brand";
import { loadSiteContent } from "@/lib/site-content";
import { isLinkLive, shareImage, words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const site = await loadSiteContent();
  const metadata = buildPageMetadata({ title: "Themes", description: words(site.section("themes")?.metaDescription), path: "/themes", image: shareImage(site, BRAND.name) });
  // An unpublished page says so; search engines are told not to keep that.
  if (!isLinkLive(site, "/themes")) metadata.robots = { index: false };
  return metadata;
}

export default async function ThemesPage() {
  return <ThemesBody site={await loadSiteContent()} />;
}
