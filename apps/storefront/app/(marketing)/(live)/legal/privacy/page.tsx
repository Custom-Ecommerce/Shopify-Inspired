import type { Metadata } from "next";
import { LegalBody } from "@/components/marketing/pages/legal-body";
import { loadSiteContent } from "@/lib/site-content";
import { legalModel } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const doc = legalModel(await loadSiteContent(), "legal-privacy");
  return buildPageMetadata({ title: doc?.title ?? "Privacy Policy", path: "/legal/privacy" });
}

export default async function LegalPage() {
  return <LegalBody site={await loadSiteContent()} docKey="legal-privacy" />;
}
