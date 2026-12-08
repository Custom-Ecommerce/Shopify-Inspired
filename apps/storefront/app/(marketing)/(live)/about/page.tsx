import type { Metadata } from "next";
import { AboutBody } from "@/components/marketing/pages/about-body";
import { loadSiteContent } from "@/lib/site-content";
import { words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const section = (await loadSiteContent()).section("about");
  return buildPageMetadata({ title: "About", description: words(section?.metaDescription), path: "/about" });
}

export default async function AboutPage() {
  return <AboutBody site={await loadSiteContent()} />;
}
