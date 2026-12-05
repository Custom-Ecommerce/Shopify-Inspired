import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AnalyticsChannelSales } from "@markaz/contracts/analytics";
import { cashierRows, channelCards, hasCounterSales, paymentRows, shiftRows, shiftTime } from "../lib/channel-report-view";
import { EXPORT_CHANNEL_OPTIONS, salesExportHref } from "../lib/sales-export";

// Sprint 10 (S10-B5, EP-34.US05.T01): the analytics page's sales by channel, payment method, cashier and shift, and the CSV by channel.

const read = (path: string) => readFileSync(join(process.cwd(), ...path.split("/")), "utf8").replace(/\r\n/g, "\n");

const channels: AnalyticsChannelSales = {
  byChannel: [
    { channel: "online", orders: 4, revenue: 4500, tax: 150 },
    { channel: "pos", orders: 4, revenue: 2500, tax: 200 },
  ],
  byPaymentMethod: [
    { channel: "online", method: "cod", orders: 3, revenue: 3000, tax: 50 },
    { channel: "pos", method: "jazzcash", orders: 1, revenue: 500, tax: 0 },
  ],
  byCashier: [
    { cashierId: "c1", name: "Ali", orders: 2, revenue: 2000, tax: 200 },
    { cashierId: "c2", name: "", orders: 1, revenue: 500, tax: 0 },
  ],
  byShift: [{ shiftId: "s1", register: "Till 2", cashierName: "Sara", firstSaleAt: "2026-12-03T04:00:00.000Z", orders: 2, revenue: 500, tax: 0 }],
};

test("channel cards: label, revenue, orders and tax, and the share of revenue", () => {
  assert.deepEqual(channelCards(channels), [
    { key: "online", label: "Online store", revenue: "PKR 4,500", detail: "4 orders, tax PKR 150", share: 64 },
    { key: "pos", label: "Counter (POS)", revenue: "PKR 2,500", detail: "4 orders, tax PKR 200", share: 36 },
  ]);
  const none = { ...channels, byChannel: channels.byChannel.map((row) => ({ ...row, orders: 0, revenue: 0, tax: 0 })) };
  assert.deepEqual(channelCards(none).map((card) => card.share), [0, 0]);
  assert.equal(hasCounterSales(channels), true);
  assert.equal(hasCounterSales(none), false);
});

test("payment, cashier and shift rows: method names, the channel under them, Pakistan time for a shift", () => {
  assert.deepEqual(paymentRows(channels), [
    { key: "online:cod", name: "Cash on delivery", sub: "Online store", orders: "3", revenue: "PKR 3,000", tax: "PKR 50" },
    { key: "pos:jazzcash", name: "JazzCash", sub: "Counter (POS)", orders: "1", revenue: "PKR 500", tax: "PKR 0" },
  ]);
  assert.deepEqual(cashierRows(channels).map((row) => row.name), ["Ali", "Unnamed cashier"]);
  assert.deepEqual(shiftRows(channels), [{ key: "s1", name: "Till 2, Sara", sub: "First sale 3 Dec, 09:00", orders: "2", revenue: "PKR 500", tax: "PKR 0" }]);
  assert.equal(shiftTime("not a date"), "");
});

test("the CSV download carries a known channel only; the counter's payment methods are filters too", () => {
  assert.deepEqual(EXPORT_CHANNEL_OPTIONS.map((option) => option.value), ["", "online", "pos"]);
  assert.equal(salesExportHref("s1", { channel: "pos" }), "/api/proxy/stores/s1/reports/sales?channel=pos");
  assert.equal(salesExportHref("s1", { channel: "shop", method: "jazzcash" }), "/api/proxy/stores/s1/reports/sales?method=jazzcash");
  assert.equal(salesExportHref("s1", { channel: "", method: "bank" }), "/api/proxy/stores/s1/reports/sales");
});

test("the page shows the channel section when the backend sends it, lists instead of tables, and the export offers the channel", () => {
  const page = read("app/(dashboard)/s/[storeId]/analytics/page.tsx");
  assert.match(page, /\{data\.channels \? <ChannelSalesSection channels=\{data\.channels\} \/> : null\}/);
  assert.match(page, /<SalesExportButton filters=\{periodRange\(days, new Date\(\)\)\} channelPicker \/>/);
  const section = read("components/dashboard/ChannelSalesSection.tsx");
  assert.doesNotMatch(section, /<table|min-w-\[|w-\[\d{3,}px\]|#[0-9a-fA-F]{3,6}\b/);
  assert.match(section, /\{counter \? \(/, "cashier and shift lists only with counter sales");
  const button = read("components/dashboard/SalesExportButton.tsx");
  assert.match(button, /channelPicker \? \{ \.\.\.filters, channel \} : filters/);
  assert.match(button, /className="h-11 w-full/);
});
