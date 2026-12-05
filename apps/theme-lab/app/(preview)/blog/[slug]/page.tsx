// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { storePaths } from "@markaz/storefront-data";
import { loadArticlePage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { adapter, theme } = await labContext();
  const { BlogPost, Unavailable } = theme.pages;
  if (!BlogPost) notFound();
  const outcome = await loadArticlePage(adapter.transport, slug);
  if (outcome.status === "not-found") notFound();
  if (outcome.status === "unavailable") return <Unavailable message="We could not load this article just now. Please try again in a moment." retryHref={storePaths.article(slug)} />;
  return <BlogPost article={outcome.article} />;
}
