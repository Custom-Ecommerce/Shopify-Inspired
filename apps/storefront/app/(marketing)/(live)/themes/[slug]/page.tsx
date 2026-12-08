import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { THEME_SLUGS } from "@markaz/platform-kit/themes";
import { ThemeDetailBody } from "@/components/marketing/pages/theme-detail-body";
import { galleryThemes, toThemeItem } from "@/content/marketing/themes";
import { BRAND } from "@/lib/brand";
import { loadSiteContent } from "@/lib/site-content";
import { isLinkLive, shareImage, themesModel } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return THEME_SLUGS.map((slug) => ({ slug }));
}

/** A theme has a page when it is finished AND the Themes showcase lists it (and the showcase itself is published). */
async function findTheme(slug: string) {
  const site = await loadSiteContent();
  const entry = galleryThemes().find((candidate) => candidate.slug === slug);
  const card = themesModel(site, galleryThemes())?.items.find((item) => item.id === slug);
  if (entry === undefined || card === undefined || !isLinkLive(site, "/themes")) return null;
  return { site, theme: toThemeItem(entry, card.image) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = await findTheme(slug);
  if (found === null) return { title: "Theme not found", robots: { index: false } };

  return buildPageMetadata({
    title: `${found.theme.name} theme`,
    description: `${found.theme.name}: ${found.theme.description} Free on every Markazify plan.`,
    path: `/themes/${found.theme.id}`,
    image: found.theme.image ?? shareImage(found.site, BRAND.name),
  });
}

export default async function ThemeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await findTheme(slug);
  if (found === null) notFound();
  return <ThemeDetailBody site={found.site} slug={slug} />;
}
