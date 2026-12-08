import type { Metadata } from "next";
import { ContactBody } from "@/components/marketing/pages/contact-body";
import { BRAND } from "@/lib/brand";
import { loadSiteContent } from "@/lib/site-content";
import { shareImage, words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const site = await loadSiteContent();
  const metadata = buildPageMetadata({ title: "Contact", description: words(site.section("support")?.contactMetaDescription), path: "/contact", image: shareImage(site, BRAND.name) });
  return metadata;
}

export default async function ContactPage() {
  return <ContactBody site={await loadSiteContent()} />;
}
