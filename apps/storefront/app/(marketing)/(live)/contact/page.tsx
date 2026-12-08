import type { Metadata } from "next";
import { ContactBody } from "@/components/marketing/pages/contact-body";
import { loadSiteContent } from "@/lib/site-content";
import { words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const section = (await loadSiteContent()).section("support");
  return buildPageMetadata({ title: "Contact", description: words(section?.contactMetaDescription), path: "/contact" });
}

export default async function ContactPage() {
  return <ContactBody site={await loadSiteContent()} />;
}
