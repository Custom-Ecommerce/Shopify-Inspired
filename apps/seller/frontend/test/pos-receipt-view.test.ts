import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PosReceipt } from "@markaz/contracts/pos";
import {
  RECEIPT_PAPERS,
  paperOf,
  receiptErrorText,
  receiptLineName,
  receiptPageStyles,
  receiptProxyPath,
  receiptRows,
  receiptStateText,
  receiptTime,
} from "../lib/pos-receipt-view";

// Sprint 10 (S10-B3, EP-34.US03.T02): the counter receipt page's pure helpers, its print CSS, and that it prints with the browser and never a driver.

const receipt = (over: Partial<PosReceipt> = {}): PosReceipt => ({
  receiptNumber: "POS-TILL1-000007",
  orderId: "MKZ-1001",
  saleId: "665f0c0c0c0c0c0c0c0c0c0c",
  storeName: "Rang Bazaar",
  header: "Main Boulevard, Lahore",
  footer: "Thank you!",
  register: "Till 1",
  cashierName: "Ayesha Khan",
  issuedAt: "2026-12-05T10:30:00.000Z",
  lines: [
    { title: "Shirt", variantTitle: "Red / M", sku: "SH-1", qty: 2, unitPrice: 1000, lineTotal: 2000 },
    { title: "Mug", variantTitle: "Default", sku: null, qty: 1, unitPrice: 450, lineTotal: 450 },
  ],
  subtotal: 2450,
  discount: 0,
  taxLabel: null,
  taxMode: null,
  taxRatePercent: 0,
  taxAmount: 0,
  total: 2450,
  payments: [{ method: "cash", label: "Cash", amount: 3000 }],
  paid: 3000,
  change: 550,
  customerPhone: null,
  voided: false,
  refunded: 0,
  ...over,
});

test("the paper is the 80 mm roll unless ?paper=a4; both papers are offered", () => {
  assert.equal(paperOf(null), "80mm");
  assert.equal(paperOf("a4"), "a4");
  assert.equal(paperOf("A4"), "80mm");
  assert.equal(paperOf("letter"), "80mm");
  assert.deepEqual(RECEIPT_PAPERS.map((p) => p.value), ["80mm", "a4"]);
});

test("the proxy path encodes the store and the sale", () => {
  assert.equal(receiptProxyPath("s1", "a/b"), "/api/proxy/stores/s1/pos/sales/a%2Fb");
});

test("a line name carries its variant, except the Default variant", () => {
  const [shirt, mug] = receipt().lines;
  assert.equal(receiptLineName(shirt), "Shirt (Red / M)");
  assert.equal(receiptLineName(mug), "Mug");
  assert.equal(receiptLineName({ ...mug, variantTitle: null }), "Mug");
});

test("the time is Pakistan time whatever the browser's zone", () => {
  const text = receiptTime("2026-12-05T19:30:00.000Z");
  assert.match(text, /6 Dec 2026/, "19:30 UTC is 00:30 the next day in Karachi");
});

test("a plain cash sale: subtotal, total, the payment and the change", () => {
  assert.deepEqual(receiptRows(receipt()), [
    { label: "Subtotal", amount: "Rs. 2,450" },
    { label: "Total", amount: "Rs. 2,450", strong: true },
    { label: "Cash", amount: "Rs. 3,000" },
    { label: "Change", amount: "Rs. 550" },
  ]);
  assert.equal(receiptStateText(receipt()), null);
});

test("discount, inclusive tax, a split payment and a refund each get a row in print order", () => {
  const rows = receiptRows(
    receipt({
      discount: 250,
      taxLabel: "GST",
      taxMode: "inclusive",
      taxRatePercent: 18,
      taxAmount: 336,
      total: 2200,
      payments: [
        { method: "cash", label: "Cash", amount: 1200 },
        { method: "jazzcash", label: "JazzCash", amount: 1000 },
      ],
      paid: 2200,
      change: 0,
      refunded: 500,
    }),
  );
  assert.deepEqual(rows.map((r) => r.label), ["Subtotal", "Discount", "GST 18% (included)", "Total", "Cash", "JazzCash", "Refunded"]);
  assert.equal(rows[1].amount, "-Rs. 250");
  assert.equal(rows[6].amount, "-Rs. 500");
  const exclusive = receiptRows(receipt({ taxLabel: "Sales tax", taxMode: "exclusive", taxRatePercent: 5, taxAmount: 123 }));
  assert.ok(exclusive.some((r) => r.label === "Sales tax 5%"));
  assert.equal(receiptStateText(receipt({ refunded: 500 })), "Rs. 500 of this sale was refunded.");
});

test("a voided sale says so on screen (the sheet itself prints VOID)", () => {
  assert.match(receiptStateText(receipt({ voided: true })) ?? "", /voided/);
});

test("errors: the role, a missing receipt, anything else", () => {
  assert.match(receiptErrorText(403), /role/);
  assert.match(receiptErrorText(404), /not found/);
  assert.equal(receiptErrorText(500), "The receipt could not be loaded.");
});

test("80 mm prints 72 mm wide with no page height and no margin; A4 is one A4 page; printing hides the shell and the controls", () => {
  const roll = receiptPageStyles("80mm");
  assert.match(roll, /\.pr-80mm \{ width: 72mm;/);
  assert.match(roll, /@page \{ margin: 0; \}/);
  assert.doesNotMatch(roll, /size: A4/);
  const a4 = receiptPageStyles("a4");
  assert.match(a4, /@page \{ size: A4; margin: 12mm; \}/);
  for (const css of [roll, a4]) {
    assert.match(css, /@media print/);
    assert.match(css, /\.pr-no-print \{ display: none !important; \}|\.pr-no-print \{ display: none !important/);
    assert.match(css, /\[data-slot="sidebar"\]/);
  }
});

test("the page prints with the browser's print window, shares by wa.me, and never calls a printer driver", () => {
  const page = readFileSync(join(process.cwd(), "app", "(dashboard)", "s", "[storeId]", "pos", "receipts", "[saleId]", "page.tsx"), "utf8");
  assert.match(page, /window\.print\(\)/);
  assert.match(page, /share\.whatsappUrl/);
  assert.match(page, /rel="noopener noreferrer"/);
  assert.match(page, /h-12/, "48 px tap targets");
  assert.doesNotMatch(page, /navigator\.(serial|usb|bluetooth)|escpos|qz\.|printer-driver/i);
  const proxy = readFileSync(join(process.cwd(), "app", "api", "proxy", "stores", "[id]", "pos", "sales", "[saleId]", "route.ts"), "utf8");
  assert.match(proxy, /proxyStoreGet\(req, id, `pos\/sales\/\$\{encodeURIComponent\(saleId\)\}`/);
});
