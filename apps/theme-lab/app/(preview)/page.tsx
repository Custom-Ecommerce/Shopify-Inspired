// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { loadHomePage } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";

export default async function LabHomePage() {
  const { adapter, theme } = await labContext();
  const { Home, Unavailable } = theme.pages;
  const outcome = await loadHomePage(adapter.transport);
  if (outcome.status === "unavailable") return <Unavailable message="We could not load this store just now. Please try again in a moment." retryHref="/" />;
  if (!Home) notFound();
  return <Home {...outcome.data} />;
}
