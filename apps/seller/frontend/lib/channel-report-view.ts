import type { AnalyticsChannel, AnalyticsChannelSales } from "@markaz/contracts/analytics";
import { ORDER_CHANNEL_PAYMENT_LABELS } from "@markaz/contracts/sales-channel";

/**
 * Sprint 10 (S10-B5, EP-34.US05.T01): the analytics page's sales by channel, payment method, cashier and cash shift. Pure: words and numbers only. The
 * figures come from the backend with the page's one rule (orders: not cancelled; revenue and tax: not cancelled, not returned). Whole rupees.
 */

export const CHANNEL_LABELS: Readonly<Record<AnalyticsChannel, string>> = { online: "Online store", pos: "Counter (POS)" };

export const CHANNEL_NOTE = "Revenue and tax leave out cancelled and returned orders. A counter sale paid two ways counts under the method that paid most of it; the CSV has every payment.";

const pkr = (amount: number): string => "PKR " + amount.toLocaleString("en-US");
const orders = (count: number): string => count.toLocaleString("en-US") + (count === 1 ? " order" : " orders");

export interface ChannelCard {
  key: AnalyticsChannel;
  label: string;
  revenue: string;
  detail: string;
  /** This channel's share of the revenue, 0 to 100, whole. */
  share: number;
}

export function channelCards(channels: AnalyticsChannelSales): ChannelCard[] {
  const total = channels.byChannel.reduce((sum, row) => sum + row.revenue, 0);
  return channels.byChannel.map((row) => ({
    key: row.channel,
    label: CHANNEL_LABELS[row.channel],
    revenue: pkr(row.revenue),
    detail: orders(row.orders) + ", tax " + pkr(row.tax),
    share: total > 0 ? Math.round((row.revenue / total) * 100) : 0,
  }));
}

export interface FigureRow {
  key: string;
  name: string;
  /** A second line under the name, or null. */
  sub: string | null;
  orders: string;
  revenue: string;
  tax: string;
}

const methodLabel = (method: string): string => (ORDER_CHANNEL_PAYMENT_LABELS as Readonly<Record<string, string>>)[method] ?? method;

export function paymentRows(channels: AnalyticsChannelSales): FigureRow[] {
  return channels.byPaymentMethod.map((row) => ({
    key: row.channel + ":" + row.method,
    name: methodLabel(row.method),
    sub: CHANNEL_LABELS[row.channel],
    orders: row.orders.toLocaleString("en-US"),
    revenue: pkr(row.revenue),
    tax: pkr(row.tax),
  }));
}

export function cashierRows(channels: AnalyticsChannelSales): FigureRow[] {
  return channels.byCashier.map((row) => ({
    key: row.cashierId,
    name: row.name || "Unnamed cashier",
    sub: null,
    orders: row.orders.toLocaleString("en-US"),
    revenue: pkr(row.revenue),
    tax: pkr(row.tax),
  }));
}

const SHIFT_TIME = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });

/** A shift's first sale in Pakistan time, e.g. "3 Dec, 09:00". */
export function shiftTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : SHIFT_TIME.format(date);
}

export function shiftRows(channels: AnalyticsChannelSales): FigureRow[] {
  return channels.byShift.map((row) => ({
    key: row.shiftId,
    name: [row.register, row.cashierName].filter(Boolean).join(", ") || "Shift",
    sub: shiftTime(row.firstSaleAt) ? "First sale " + shiftTime(row.firstSaleAt) : null,
    orders: row.orders.toLocaleString("en-US"),
    revenue: pkr(row.revenue),
    tax: pkr(row.tax),
  }));
}

/** True when the period has a counter sale: only then are the cashier and shift lists worth showing. */
export const hasCounterSales = (channels: AnalyticsChannelSales): boolean => channels.byChannel.some((row) => row.channel === "pos" && row.orders > 0);
