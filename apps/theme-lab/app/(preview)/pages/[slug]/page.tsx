// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { contentToPlainText } from "@markaz/platform-kit/content-markdown";
import { storePaths } from "@markaz/storefront-data";
import { loadContentPage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { adapter, theme } = await labContext();
  const { Content, Unavailable } = theme.pages;
  const outcome = await loadContentPage(adapter.transport, slug);
  if (outcome.status === "ok") return <Content title={outcome.page.title} body={contentToPlainText(outcome.page.content)} content={outcome.page.content} slug={slug} />;
  if (outcome.status === "unavailable") return <Unavailable message="We could not load this page just now. Please try again in a moment." retryHref={storePaths.page(slug)} />;
  notFound();
}
