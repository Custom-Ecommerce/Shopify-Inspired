// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { loadCatalogPage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabCatalogPage() {
  const { adapter, theme } = await labContext();
  const { Catalog } = theme.pages;
  return <Catalog data={await loadCatalogPage(adapter.transport)} />;
}
