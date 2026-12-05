import type { PosReceipt, PosReceiptLine, PosSaleView } from "@markaz/contracts/pos";
import { formatRs } from "./format";

/**
 * Sprint 10 (S10-B3, EP-34.US03.T02): the counter receipt page. Pure: the paper sizes, the print CSS, the rows under the items and the texts. No React and
 * no fetch. The receipt is the one the sale stored (GET /api/stores/:id/pos/sales/:saleId); nothing here is computed again. Printing is the browser's own
 * print dialog (a thermal printer is picked there, or "Save as PDF"): the portal never talks to a printer driver.
 */

export type ReceiptPaper = "80mm" | "a4";

export const RECEIPT_PAPERS: readonly { value: ReceiptPaper; label: string }[] = [
  { value: "80mm", label: "80 mm receipt" },
  { value: "a4", label: "A4 page" },
];

/** ?paper= from the address; anything else is the thermal roll, the counter's default. */
export const paperOf = (value: string | null | undefined): ReceiptPaper => (value === "a4" ? "a4" : "80mm");

/** What GET .../pos/sales/:saleId answers. */
export interface PosSaleRead {
  sale: PosSaleView;
  receipt: PosReceipt;
  share?: { text: string; whatsappUrl: string };
}

export const receiptProxyPath = (storeId: string, saleId: string): string =>
  `/api/proxy/stores/${encodeURIComponent(storeId)}/pos/sales/${encodeURIComponent(saleId)}`;

/** "Shirt (Red / M)"; the "Default" variant adds nothing. */
export const receiptLineName = (line: PosReceiptLine): string =>
  line.variantTitle && line.variantTitle !== "Default" ? `${line.title} (${line.variantTitle})` : line.title;

/** The time on the receipt, Pakistan time, the same on the server and in the browser. */
export const receiptTime = (iso: string): string =>
  new Date(iso).toLocaleString("en-PK", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });

export interface ReceiptRow {
  label: string;
  amount: string;
  strong?: boolean;
}

/** The rows under the items, in print order: subtotal, discount, tax, total, each payment, change, then a refund if there was one. */
export function receiptRows(receipt: PosReceipt): ReceiptRow[] {
  const rows: ReceiptRow[] = [{ label: "Subtotal", amount: formatRs(receipt.subtotal) }];
  if (receipt.discount > 0) rows.push({ label: "Discount", amount: `-${formatRs(receipt.discount)}` });
  if (receipt.taxLabel && receipt.taxAmount > 0) {
    const label = `${receipt.taxLabel} ${receipt.taxRatePercent}%${receipt.taxMode === "inclusive" ? " (included)" : ""}`;
    rows.push({ label, amount: formatRs(receipt.taxAmount) });
  }
  rows.push({ label: "Total", amount: formatRs(receipt.total), strong: true });
  for (const payment of receipt.payments) rows.push({ label: payment.label, amount: formatRs(payment.amount) });
  if (receipt.change > 0) rows.push({ label: "Change", amount: formatRs(receipt.change) });
  if (receipt.refunded > 0) rows.push({ label: "Refunded", amount: `-${formatRs(receipt.refunded)}` });
  return rows;
}

/** A line above the receipt on screen (never printed) when the sale is not a plain paid sale any more. */
export function receiptStateText(receipt: PosReceipt): string | null {
  if (receipt.voided) return "This sale was voided. The receipt prints with VOID on it.";
  if (receipt.refunded > 0) return `${formatRs(receipt.refunded)} of this sale was refunded.`;
  return null;
}

export function receiptErrorText(status: number): string {
  if (status === 403) return "Your role in this store cannot open counter receipts.";
  if (status === 404) return "This receipt was not found in this store.";
  return "The receipt could not be loaded.";
}

/**
 * The print CSS. 80 mm: the content is 72 mm wide (the printable width of an 80 mm roll) with no page margin; the roll's length is the printer driver's, so
 * no page height is set (a fixed height would cut a long receipt into pages). A4: one portrait page with a 12 mm margin. Printing hides the dashboard shell
 * and every control, as the order print page does.
 */
export function receiptPageStyles(paper: ReceiptPaper): string {
  const page = paper === "a4" ? "@page { size: A4; margin: 12mm; }" : "@page { margin: 0; }";
  return `
.pr-sheet { background: #fff; color: #000; box-sizing: border-box; overflow-wrap: anywhere; box-shadow: 0 1px 6px rgb(0 0 0 / 0.25); font-variant-numeric: tabular-nums; }
.pr-80mm { width: 72mm; max-width: 100%; padding: 3mm 0; font-size: 9pt; line-height: 1.3; }
.pr-a4 { width: 186mm; max-width: 100%; padding: 10mm; font-size: 11pt; line-height: 1.4; }
.pr-center { text-align: center; }
.pr-store { font-weight: 700; font-size: 1.25em; }
.pr-muted { font-size: 0.85em; }
.pr-rule { border-top: 0.3mm dashed #000; margin: 2mm 0; }
.pr-row { display: flex; justify-content: space-between; gap: 2mm; }
.pr-row > :last-child { text-align: right; flex-shrink: 0; }
.pr-strong { font-weight: 700; }
.pr-void { border: 0.6mm solid #000; text-align: center; font-weight: 800; font-size: 1.6em; margin: 2mm 0; }
.pr-a4 .pr-store { font-size: 1.6em; }

${page}

@media print {
  html, body { background: #fff !important; }
  [data-slot="sidebar"], [data-slot="sidebar-gap"], [data-slot="sidebar-container"], [data-slot="sidebar-rail"], header, div[role="alert"].fixed, .pr-no-print { display: none !important; }
  [data-slot="sidebar-wrapper"], [data-slot="sidebar-inset"], [data-slot="sidebar-inset"] > div, .pr-root {
    display: block !important; min-height: 0 !important; height: auto !important; width: auto !important; max-width: none !important;
    margin: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important;
  }
  .pr-sheet { box-shadow: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pr-80mm { width: 72mm; margin: 0 4mm; }
  .pr-a4 { width: auto; padding: 0; }
}
`;
}
