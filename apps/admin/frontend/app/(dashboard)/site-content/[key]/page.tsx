import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionView } from "@/components/site-content/section-view";
import { SITE_SECTION_META, isSiteSectionKey } from "@/lib/contracts";

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  return { title: isSiteSectionKey(key) ? SITE_SECTION_META[key].label + " · Site content" : "Site content" };
}

export default async function SiteContentSectionPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isSiteSectionKey(key)) notFound();
  return <SectionView sectionKey={key} />;
}
