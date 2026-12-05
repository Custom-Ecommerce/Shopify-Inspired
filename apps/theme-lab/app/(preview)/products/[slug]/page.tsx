// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { storePaths } from "@markaz/storefront-data";
import { loadProductPage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { adapter, theme } = await labContext();
  const { Product, Unavailable } = theme.pages;
  const outcome = await loadProductPage(adapter.transport, slug);
  if (outcome.status === "not-found") notFound();
  if (outcome.status === "unavailable") return <Unavailable message="We could not load this product just now. Please try again in a moment." retryHref={storePaths.product(slug)} />;
  return <Product slug={slug} product={outcome.product} reviews={outcome.reviews ?? null} />;
}
