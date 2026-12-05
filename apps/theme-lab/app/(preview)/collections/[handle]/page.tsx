// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { loadCollectionPage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabCollectionPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const { adapter, theme } = await labContext();
  const { Collection, Unavailable } = theme.pages;
  if (!Collection) notFound();
  const outcome = await loadCollectionPage(adapter.transport, handle);
  if (outcome.status === "not-found") notFound();
  if (outcome.status === "unavailable") return <Unavailable message="We could not load this collection just now." retryHref={"/collections/" + encodeURIComponent(handle)} />;
  return <Collection slug={handle} category={outcome.category} products={outcome.products} />;
}
