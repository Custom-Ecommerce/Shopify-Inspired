// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { labContext } from "@/lib/lab-context";

export default async function LabTrackPage({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const raw = (await searchParams).order;
  const orderId = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, 40);
  const { OrderTracking } = (await labContext()).theme.pages;
  return <OrderTracking orderId={orderId || undefined} />;
}
