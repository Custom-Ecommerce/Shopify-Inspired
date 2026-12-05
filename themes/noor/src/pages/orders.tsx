"use client";

import { Copy, ExternalLink, SearchX, TriangleAlert, Truck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  formatPublishedDate,
  orderTotalRows,
  paymentSummary,
  storePaths,
  toMoney,
  whatHappensNext,
  type OrderConfirmationPageProps,
  type OrderStatus,
  type OrderTrackingPageProps,
  type StorefrontOrder,
} from "@markaz/storefront-data";
import { useConfirmedOrder, useOrderLookup, useOrderTracking } from "@markaz/storefront-data/client";
import { Totals } from "../components/cart-parts";
import { LookupLayout } from "../components/lookup-layout";
import { Skeleton } from "../components/states";
import { useNoor } from "../components/store-context";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Field, FieldError } from "../ui/field";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Order placed",
  confirmed: "Confirmed",
  processing: "Being packed",
  dispatched: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

/* Order pages are one narrow centred column, divided by hair lines. */
const COLUMN = "mx-auto w-full max-w-2xl px-5 n-tail";
const CARD = "border border-border p-5 md:p-6";

type Lookup = ReturnType<typeof useOrderLookup> | ReturnType<typeof useOrderTracking>;

function LookupForm({ lookup, button }: { lookup: Lookup; button: string }) {
  return (
    <form
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void lookup.submit();
      }}
      className={cn(CARD, "flex flex-col gap-4")}
    >
      <Field label="Order number" value={lookup.values.orderId} error={lookup.errors.orderId} hint="In your confirmation, for example ORD-1001." onChange={(event) => lookup.setField("orderId", event.target.value)} dir="ltr" />
      <Field label="Mobile number used for the order" type="tel" inputMode="tel" placeholder="03001234567" value={lookup.values.phone} error={lookup.errors.phone} onChange={(event) => lookup.setField("phone", event.target.value)} />
      {lookup.status === "not_found" ? (
        <div role="alert" className="flex items-start gap-2">
          <SearchX aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
          <p className="text-small text-destructive">No order matches that number and phone. Check both and try again.</p>
        </div>
      ) : null}
      {lookup.failure ? (
        <div role="alert">
          <FieldError>{lookup.failure.kind === "rate_limited" ? "Too many tries. Please wait a moment and try again." : "We could not reach the store. Please try again."}</FieldError>
        </div>
      ) : null}
      <Button type="submit" loading={lookup.status === "searching"} className="w-full">
        {lookup.status === "searching" ? "Looking" : button}
      </Button>
    </form>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const { toast } = useNoor();
  const copy = () => {
    navigator.clipboard?.writeText(value).then(
      () => toast({ message: label + " copied" }),
      () => toast({ message: "Could not copy. Select the number and copy it." }),
    );
  };
  return (
    <button type="button" onClick={copy} aria-label={"Copy " + label.toLocaleLowerCase()} className="inline-flex size-11 items-center justify-center hover:bg-current/10">
      <Copy aria-hidden className="size-4" />
    </button>
  );
}

function OrderCard({ order, whatsapp }: { order: StorefrontOrder; whatsapp?: string | null }) {
  const payment = paymentSummary(order);
  const rows = orderTotalRows(order);
  const total = rows[rows.length - 1];
  const cancelled = order.status === "cancelled";
  return (
    <div className={cn(COLUMN, "flex flex-col gap-4")}>
      <div className="flex flex-col items-center gap-4 pt-12 text-center md:pt-20">
        <h1 className="text-h1">{order.status === "pending" ? "Order placed, thank you" : order.status === "delivered" ? "Order delivered" : cancelled ? "Order cancelled" : "Your order: " + STATUS_LABELS[order.status].toLocaleLowerCase()}</h1>
        <p className="flex flex-wrap items-center justify-center gap-x-1 text-small text-muted-foreground">
          Order <strong dir="ltr">{order.orderId}</strong>
          <CopyButton value={order.orderId} label="Order number" />
          {formatPublishedDate(order.createdAt)}
        </p>
      </div>
      <p className="border-y border-border py-6 text-center">{whatHappensNext(order)}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button asChild>
          <Link href={storePaths.track(order.orderId)}>
            Track this order
          </Link>
        </Button>
        {whatsapp ? (
          <Button asChild variant="outline">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              Ask on WhatsApp
            </a>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href={storePaths.catalog}>Continue shopping</Link>
          </Button>
        )}
      </div>
      <section aria-label="What you ordered" className={CARD}>
        <h2 className="pb-2 text-h3">What you ordered</h2>
        <ul>
          {order.items.map((item) => (
            <li key={item.productId + item.variantId} className="flex justify-between gap-4 border-b border-border py-3">
              <span className="min-w-0">
                <span dir="auto" className="block text-small">
                  {item.title}
                </span>
                <span className="text-caption text-muted-foreground">
                  {item.variantTitle && item.variantTitle !== "Default" ? item.variantTitle + " · " : ""}Quantity {item.qty}
                </span>
              </span>
              <span className="shrink-0 text-small tabular-nums">{toMoney(item.lineTotal).formatted}</span>
            </li>
          ))}
        </ul>
        <div className="pt-4">
          <Totals totalLabel={total?.label ?? "Total"} total={total?.value ?? ""} rows={rows.slice(0, -1).map((row) => ({ label: row.label, value: row.value }))} />
        </div>
      </section>
      <dl className={cn(CARD, "grid gap-5 sm:grid-cols-2")}>
        <div>
          <dt className="pb-1 text-small font-semibold">Delivering to</dt>
          <dd dir="auto" className="text-small text-subtle">
            {order.customerName}
            <br />
            {order.address}
            {order.city ? ", " + order.city : ""}
            <br />
            <span dir="ltr">{order.phone}</span>
          </dd>
        </div>
        <div>
          <dt className="pb-1 text-small font-semibold">Payment</dt>
          <dd className="text-small text-subtle">
            {payment.method}: {payment.state}
          </dd>
        </div>
      </dl>
      {whatsapp ? (
        <Button asChild variant="link" size="bare" className="self-center">
          <Link href={storePaths.catalog}>Continue shopping</Link>
        </Button>
      ) : null}
    </div>
  );
}

export function OrderConfirmationPage({ orderId, sellerWhatsappLink }: OrderConfirmationPageProps) {
  const confirmed = useConfirmedOrder(orderId);
  const lookup = useOrderLookup(orderId);
  const order = confirmed.order ?? lookup.order;
  if (order) return <OrderCard order={order} whatsapp={sellerWhatsappLink} />;
  if (confirmed.status === "loading") {
    return (
      <div role="status" className={cn(COLUMN, "flex flex-col items-center gap-4 pt-14")}>
        <span className="sr-only">Loading your order</span>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  return (
    <LookupLayout title="Your order" note="Enter the order number and your mobile number to see the details." points={["The order number is in your confirmation.", "Use the mobile number you gave at checkout."]}>
      <LookupForm lookup={lookup} button="Show order" />
    </LookupLayout>
  );
}

export function OrderTrackingPage({ orderId }: OrderTrackingPageProps) {
  const lookup = useOrderTracking(orderId);
  const tracking = lookup.tracking;
  const stopped = tracking && (tracking.status === "cancelled" || tracking.status === "returned");
  const steps: OrderStatus[] = stopped ? ["pending", tracking.status] : ["pending", "confirmed", "processing", "dispatched", "delivered"];
  const reached = tracking ? steps.indexOf(tracking.status) : -1;
  return (
    <LookupLayout title="Track your order" note="No account needed: your order number and mobile number are enough." points={["The order number is in your confirmation.", "Each step shows its date once it happens."]}>
      <LookupForm lookup={lookup} button="Track order" />
      {tracking ? (
        <section aria-label="Order status" className={cn(CARD, "animate-fade")}>
          <div aria-live="polite" className="flex items-center gap-3 border-b border-border pb-4">
            {stopped ? <TriangleAlert aria-hidden className="size-6 shrink-0 text-warning" /> : <Truck aria-hidden className="size-6 shrink-0" />}
            <h2 className="min-w-0">
              <span className="block font-sans text-small text-muted-foreground">
                Order <span dir="ltr">{tracking.orderId}</span>
              </span>
              <span className="text-h2">{STATUS_LABELS[tracking.status]}</span>
            </h2>
          </div>
          <ol className="pt-5">
            {steps.map((step, index) => {
              const done = index <= reached;
              const current = index === reached;
              return (
                <li key={step} aria-current={current ? "step" : undefined} className="relative flex gap-4 pb-7 last:pb-0">
                  {index < steps.length - 1 ? <span aria-hidden className={cn("absolute start-[0.40625rem] top-4 bottom-0 w-px", index < reached ? "bg-primary" : "bg-border")} /> : null}
                  <span aria-hidden className={cn("relative mt-1 size-3.5 shrink-0 rounded-full border", done ? "border-primary bg-primary" : "border-input bg-background", current && "outline outline-offset-2 outline-primary")} />
                  <span className="flex flex-col">
                    <span className={cn("text-small", done ? "font-semibold" : "text-muted-foreground")}>{STATUS_LABELS[step]}</span>
                    <span className="text-caption text-muted-foreground">{formatPublishedDate(tracking.dates[step]) ?? (done ? "" : "Not yet")}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          {tracking.courier || tracking.trackingNumber ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 bg-surface p-4">
              <p className="flex items-center gap-1 text-small">
                <span>
                  {tracking.courier} <strong dir="ltr">{tracking.trackingNumber}</strong>
                </span>
                {tracking.trackingNumber ? <CopyButton value={tracking.trackingNumber} label="Tracking number" /> : null}
              </p>
              {tracking.trackingUrl ? (
                <Button asChild variant="outline" size="md">
                  <a href={tracking.trackingUrl} target="_blank" rel="noopener noreferrer">
                    Follow the parcel <ExternalLink aria-hidden className="size-4" />
                  </a>
                </Button>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}
    </LookupLayout>
  );
}
