import { test } from "node:test";
import assert from "node:assert/strict";
import type { PosCatalogProduct } from "@markaz/contracts/pos";
import { SCAN_MAX_GAP_MS, ScanBuffer, cameraScanSupported, enterAction, exactMatch, isScannerBurst } from "../lib/pos-scanner";

// Sprint 10 (S10-B4): the USB scanner is simulated (the owner has none). A scanner types the code fast and presses Enter; these tests send such bursts of
// key events, and a person's slow typing, into the same buffer the search box uses.

/** Sends a code as key events, `gap` ms apart, then Enter; answers what Enter gave. */
function type(buffer: ScanBuffer, code: string, gap: number, start = 1000) {
  let at = start;
  for (const key of code) {
    buffer.push(key, at);
    at += gap;
  }
  return buffer.push("Enter", at);
}

const products: PosCatalogProduct[] = [
  {
    productId: "p1",
    title: "Lawn kurta",
    variants: [
      { variantId: "v1", title: "Small", sku: "KUR-S", barcode: "8961234567890", price: 2500, stock: 3 },
      { variantId: "v2", title: "Large", sku: "KUR-L", barcode: null, price: 2700, stock: 0 },
    ],
  },
  { productId: "p2", title: "Chai mug", variants: [{ variantId: "v3", title: "Default", sku: "MUG-1", barcode: "5000112637922", price: 450, stock: null }] },
];

test("a scanner burst (13 digits, 5 ms apart, then Enter) is a scan; a person typing 150 ms apart is not", () => {
  const buffer = new ScanBuffer();
  assert.deepEqual(type(buffer, "8961234567890", 5), { code: "8961234567890", scanned: true });
  assert.deepEqual(type(buffer, "kurta", 150, 5000), { code: "a", scanned: false }, "slow keys: each pause starts a new run");
  assert.equal(type(buffer, "MUG", 5, 9000)?.scanned, false, "too short for a scan");
});

test("two scans in a row are two codes; a pause inside a code breaks the burst; other keys are ignored", () => {
  const buffer = new ScanBuffer();
  assert.equal(type(buffer, "5000112637922", 4, 0)?.code, "5000112637922");
  assert.equal(type(buffer, "8961234567890", 4, 200)?.code, "8961234567890");
  const strokes = [..."89612345"].map((key, i) => ({ key, at: i * 5 + (i === 4 ? SCAN_MAX_GAP_MS * 3 : 0) }));
  assert.equal(isScannerBurst(strokes), false);
  assert.equal(buffer.push("Shift", 1), null);
  assert.equal(buffer.push("ArrowLeft", 2), null);
});

test("Enter after a scan: the exact barcode or SKU adds that variant (any letter case)", () => {
  const byBarcode = enterAction(products, "8961234567890", true);
  assert.equal(byBarcode.kind, "add");
  assert.equal(byBarcode.kind === "add" ? byBarcode.variant.variantId : "", "v1");
  const bySku = enterAction(products, "mug-1", false);
  assert.equal(bySku.kind === "add" ? bySku.variant.variantId : "", "v3");
  assert.equal(exactMatch(products, "  "), null);
});

test("Enter on a name: one product of one variant is added; more results stay on screen; a scan that matches nothing says so", () => {
  assert.equal(enterAction([products[1]!], "chai", false).kind, "add");
  assert.deepEqual(enterAction(products, "kurta", false), { kind: "show" });
  assert.deepEqual(enterAction([products[0]!], "kurta", false), { kind: "show" }, "two variants: the cashier picks");
  assert.deepEqual(enterAction([], "123456", true), { kind: "not_found", message: "No product has the code 123456." });
  assert.deepEqual(enterAction([], "zzz", false), { kind: "show" });
});

test("the camera button needs BarcodeDetector and getUserMedia; without them (or on the server) there is none", () => {
  assert.equal(cameraScanSupported(undefined), false);
  assert.equal(cameraScanSupported({}), false);
  assert.equal(cameraScanSupported({ BarcodeDetector: function () {}, navigator: {} }), false);
  assert.equal(cameraScanSupported({ BarcodeDetector: function () {}, navigator: { mediaDevices: { getUserMedia: () => null } } }), true);
});
