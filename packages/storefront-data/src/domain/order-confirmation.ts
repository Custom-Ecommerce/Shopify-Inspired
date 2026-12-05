import { toMoney } from "./money";
import type { Money } from "./money";
import { toTaxLine } from "../view-models/tax-line";
import type { StorefrontOrder } from "../transport/types";

/*
 * Sprint 11 (S11-B3, EP-35.US02.T04, FIX NOW A): the order confirmation words and money rows, theme-neutral. They used to live in the Stiletto theme
 * (adapters/last-order.ts, adapters/order-totals.ts); every theme now uses this one copy. Pure (no React, no browser), so server code and checks can read it.
 */

/** The facts the payment wording reads. */
export interface OrderPaymentFacts {
  paymentMethod: string;
  paymentStatus: string;
  status: string;
}

/** How the order is being paid, and where that stands, in the words an order page uses. */
export function paymentSummary(order: OrderPaymentFacts): { method: string; state: string } {
  if (order.paymentMethod === "card") {
    if (order.paymentStatus === "paid") return { method: "Card", state: "Paid" };
    return { method: "Card", state: order.status === "cancelled" ? "Payment not completed" : "Awaiting payment" };
  }
  if (order.paymentStatus === "collected") return { method: "Cash on Delivery", state: "Paid" };
  return { method: "Cash on Delivery", state: order.status === "cancelled" ? "Not charged" : "Pay when it arrives" };
}

/** The one sentence on what happens now. */
export function whatHappensNext(order: OrderPaymentFacts): string {
  if (order.status === "cancelled") return "This order was cancelled. Nothing more will happen, and you can place a new order at any time.";
  if (order.paymentMethod === "card" && order.paymentStatus !== "paid") return "We are waiting to hear that your payment went through. This page updates by itself, and an unpaid order is cancelled when the payment window closes.";
  return "We will confirm your order and contact you on WhatsApp, then send it out. You can follow it from the tracking page.";
}

/** True while a card order has not been confirmed as paid yet (the confirmation page reads it again for a short while). */
export function awaitingCardPayment(order: OrderPaymentFacts): boolean {
  return order.paymentMethod === "card" && order.paymentStatus === "unpaid" && order.status !== "cancelled";
}

/** One money row of an order confirmation. `money` is the amount as the view models carry it; `value` is the text to show. */
export interface OrderTotalRow {
  key: "subtotal" | "discount" | "delivery" | "tax" | "total";
  label: string;
  /** The amount, or null for a free delivery. */
  money: Money | null;
  value: string;
  strong?: boolean;
}

export type OrderMoney = Pick<StorefrontOrder, "subtotal" | "discount" | "deliveryCharges" | "total" | "taxAmount" | "taxMode" | "taxLabel">;

/** The default text of an amount: the view model's Money.formatted. A theme may pass its own formatter only to keep an existing look. */
export const formatMoneyAmount = (amount: number): string => toMoney(Math.round(amount)).formatted;

/**
 * Sprint 8 (S8-B1, D-118): the money rows of an order confirmation, in the order the shopper reads them. The tax row appears only when the order carries tax: "Tax"
 * for an exclusive tax (part of the total), "Tax (included)" for an inclusive one (already in the prices; the total is unchanged). Delivery at 0 reads "Free".
 */
export function orderTotalRows(order: OrderMoney, format: (amount: number) => string = formatMoneyAmount): OrderTotalRow[] {
  const row = (key: OrderTotalRow["key"], label: string, amount: number, prefix = ""): OrderTotalRow => ({ key, label, money: toMoney(Math.round(amount)), value: prefix + format(amount) });
  const rows: OrderTotalRow[] = [row("subtotal", "Subtotal", order.subtotal)];
  if (order.discount > 0) rows.push(row("discount", "Discount", order.discount, "-"));
  rows.push(order.deliveryCharges > 0 ? row("delivery", "Delivery", order.deliveryCharges) : { key: "delivery", label: "Delivery", money: null, value: "Free" });
  const tax = toTaxLine(order);
  if (tax) rows.push(row("tax", tax.label, tax.amount.amount));
  rows.push({ ...row("total", "Total", order.total), strong: true });
  return rows;
}
