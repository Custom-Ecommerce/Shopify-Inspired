// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { notFound } from "next/navigation";
import { labContext } from "@/lib/lab-context";

export default async function LabFeedbackPage({ searchParams }: { searchParams: Promise<{ product?: string; order?: string }> }) {
  const query = await searchParams;
  const { Feedback } = (await labContext()).theme.pages;
  if (!Feedback) notFound();
  return <Feedback productSlug={query.product?.slice(0, 120) || undefined} orderId={query.order?.slice(0, 40) || undefined} />;
}
