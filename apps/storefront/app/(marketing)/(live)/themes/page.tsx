import type { Metadata } from "next";
import { ThemesBody } from "@/components/marketing/pages/themes-body";
import { loadSiteContent } from "@/lib/site-content";
import { words } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const section = (await loadSiteContent()).section("themes");
  return buildPageMetadata({ title: "Themes", description: words(section?.metaDescription), path: "/themes" });
}

export default async function ThemesPage() {
  return <ThemesBody site={await loadSiteContent()} />;
}
