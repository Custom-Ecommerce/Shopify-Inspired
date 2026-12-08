import type { Metadata } from "next";
import { LegalBody } from "@/components/marketing/pages/legal-body";
import { loadSiteContent } from "@/lib/site-content";
import { legalModel } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const doc = legalModel(await loadSiteContent(), "legal-cookies");
  return buildPageMetadata({ title: doc?.title ?? "Cookie Policy", path: "/legal/cookies" });
}

export default async function LegalPage() {
  return <LegalBody site={await loadSiteContent()} docKey="legal-cookies" />;
}
