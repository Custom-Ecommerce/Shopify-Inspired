// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { MAX_SEARCH_LENGTH, storePaths } from "@markaz/storefront-data";
import { loadSearchPage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabSearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] ?? "" : raw ?? "").trim().slice(0, MAX_SEARCH_LENGTH);
  const { adapter, theme } = await labContext();
  const { Search, Unavailable } = theme.pages;
  const outcome = await loadSearchPage(adapter.transport, query);
  if (outcome.status === "unavailable") return <Unavailable message="Search is not available right now. Please try again in a moment." retryHref={query ? storePaths.searchFor(query) : storePaths.search} />;
  return <Search query={query} results={outcome.results} />;
}
