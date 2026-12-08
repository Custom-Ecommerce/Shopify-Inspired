import type { Metadata } from "next";
import { LegalBody } from "@/components/marketing/pages/legal-body";
import { loadSiteContent } from "@/lib/site-content";
import { legalModel } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const doc = legalModel(await loadSiteContent(), "legal-terms");
  return buildPageMetadata({ title: doc?.title ?? "Terms of Service", path: "/legal/terms" });
}

export default async function LegalPage() {
  return <LegalBody site={await loadSiteContent()} docKey="legal-terms" />;
}
