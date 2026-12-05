// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { labContext } from "@/lib/lab-context";

export default async function LabFavouritesPage() {
  const { Favourites } = (await labContext()).theme.pages;
  if (!Favourites) notFound();
  return <Favourites />;
}
