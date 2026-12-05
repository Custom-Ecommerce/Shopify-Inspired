// Theme Lab preview page (S11-B4): the same loader and props as the storefront container for this page; only the data source differs.
import { labContext } from "@/lib/lab-context";

export default async function LabOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const { OrderConfirmation } = (await labContext()).theme.pages;
  return <OrderConfirmation orderId={orderId.slice(0, 40)} sellerWhatsappLink="https://wa.me/923001234567" />;
}
