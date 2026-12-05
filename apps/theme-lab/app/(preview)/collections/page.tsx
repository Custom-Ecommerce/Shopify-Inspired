// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { loadStoreChrome } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabCollectionsPage() {
  const { adapter, theme } = await labContext();
  const { Collections } = theme.pages;
  if (!Collections) notFound();
  const chrome = await loadStoreChrome(adapter.transport);
  return <Collections categories={chrome.categories} />;
}
