// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { storePaths } from "@markaz/storefront-data";
import { loadBlogList } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabBlogPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const parsed = Number.parseInt((await searchParams).page ?? "1", 10);
  const page = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
  const { adapter, theme } = await labContext();
  const { Blog, Unavailable } = theme.pages;
  if (!Blog) notFound();
  const outcome = await loadBlogList(adapter.transport, page);
  if (outcome.status === "unavailable") return <Unavailable message="We could not load the journal just now. Please try again in a moment." retryHref={storePaths.blog} />;
  return <Blog articles={outcome.articles} page={outcome.page} totalPages={outcome.totalPages} />;
}
