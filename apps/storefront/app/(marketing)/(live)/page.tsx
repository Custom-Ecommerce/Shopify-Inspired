import type { Metadata } from "next";
import { HomeBody } from "@/components/marketing/pages/home-body";
import { loadSiteContent } from "@/lib/site-content";
import { heroModel } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const hero = heroModel(await loadSiteContent());
  return buildPageMetadata({ description: hero?.lead, path: "/" });
}

export default async function MarketingPage() {
  return <HomeBody site={await loadSiteContent()} />;
}
