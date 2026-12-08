/** Shared display text for the seller dashboard. */

/** Money on the orders screens: "Rs. 4,500". A fixed locale, so the server and the browser always print the same thing. */
export const formatRs = (amount: number): string => `Rs. ${amount.toLocaleString("en-US")}`;

// Sprint 15 phase 5 (C2): one way to write a date on the home and orders screens, always Pakistan time, whatever the computer or the server is set to.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const PAKISTAN_OFFSET_MS = 5 * 60 * 60 * 1000;

/** The moment moved to Pakistan time (no daylight saving there), to be read with the getUTC functions. Null for a value that is not a date. */
function inPakistan(value: string | Date): Date | null {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : new Date(time + PAKISTAN_OFFSET_MS);
}

/** "30 Nov 2026". */
export function formatDate(value: string | Date): string {
  const at = inPakistan(value);
  return at === null ? "—" : `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${at.getUTCFullYear()}`;
}

/** "30 Nov 2026, 4:05 pm". */
export function formatDateTime(value: string | Date): string {
  const at = inPakistan(value);
  if (at === null) return "—";
  const hour = at.getUTCHours();
  const minute = String(at.getUTCMinutes()).padStart(2, "0");
  return `${formatDate(value)}, ${hour % 12 === 0 ? 12 : hour % 12}:${minute} ${hour < 12 ? "am" : "pm"}`;
}

/** Today in Pakistan as YYYY-MM-DD, the form the order list's from and to take. */
export function pakistanToday(now: Date): string {
  return new Date(now.getTime() + PAKISTAN_OFFSET_MS).toISOString().slice(0, 10);
}

const STOCK_STATUS_LABELS: Record<string, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

const withSpaces = (value: string): string => value.replace(/_/g, " ");

/** "in_stock" becomes "In stock". Anything else is shown readably rather than hidden. */
export function stockStatusLabel(status: string): string {
  const known = STOCK_STATUS_LABELS[status];
  if (known) return known;
  const text = withSpaces(status);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const STOCK_REASON_LABELS: Record<string, string> = {
  storefront_order: "Customer order",
  storefront_order_released: "Order not saved, stock returned",
  order_cancelled: "Order cancelled, stock returned",
};

/** The reason on a stock history row. A seller's own typed reason, or an unknown one, is shown as it is, without underscores. */
export function stockReasonLabel(reason: string): string {
  return STOCK_REASON_LABELS[reason] ?? withSpaces(reason);
}
