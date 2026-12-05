// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { labContext } from "@/lib/lab-context";

export default async function LabNotFound() {
  const { NotFound } = (await labContext()).theme.pages;
  return <NotFound />;
}
