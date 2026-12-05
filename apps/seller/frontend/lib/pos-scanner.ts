import type { PosCatalogProduct, PosCatalogVariant } from "@markaz/contracts/pos";

/**
 * Sprint 10 (S10-B4, EP-34.US04.T01): a USB barcode scanner is a keyboard. It types the code very fast and presses Enter. The search box of the counter keeps
 * the focus, so a scan arrives there like typing; this file tells a scan from a person typing (the keys come much faster) and finds the variant a code
 * names. Pure: the timings are passed in, so a test can send a burst of keys. Hardware is simulated: nothing here talks to a device.
 */

/** A scanner sends its keys within a few milliseconds of each other; a person rarely types two keys within 35 ms, let alone a whole code. */
export const SCAN_MAX_GAP_MS = 35;
/** The shortest code taken as a scan (EAN-8 is 8; short shop codes exist). */
export const SCAN_MIN_LENGTH = 4;

export interface KeyStroke {
  key: string;
  at: number;
}

/** True when the keys before Enter look like a scanner: enough characters, each within SCAN_MAX_GAP_MS of the one before. */
export function isScannerBurst(strokes: readonly KeyStroke[]): boolean {
  const chars = strokes.filter((stroke) => stroke.key.length === 1);
  if (chars.length < SCAN_MIN_LENGTH) return false;
  for (let i = 1; i < chars.length; i += 1) if (chars[i]!.at - chars[i - 1]!.at > SCAN_MAX_GAP_MS) return false;
  return true;
}

/**
 * The keys typed since the last Enter, kept for isScannerBurst. A pause longer than the scanner gap starts a new run, so a person typing slowly and then a
 * scan are told apart.
 */
export class ScanBuffer {
  private strokes: KeyStroke[] = [];

  /** Feeds one keydown. Returns the code and whether it was a scan when the key is Enter; null otherwise. */
  push(key: string, at: number): { code: string; scanned: boolean } | null {
    if (key === "Enter") {
      const code = this.strokes.map((stroke) => stroke.key).join("");
      const scanned = isScannerBurst(this.strokes);
      this.strokes = [];
      return { code, scanned };
    }
    if (key.length !== 1) return null;
    const last = this.strokes[this.strokes.length - 1];
    if (last && at - last.at > SCAN_MAX_GAP_MS) this.strokes = [];
    this.strokes.push({ key, at });
    return null;
  }

  reset(): void {
    this.strokes = [];
  }
}

const norm = (value: string | null | undefined): string => (value ?? "").trim().toLowerCase();

/** The variant whose barcode or SKU is exactly the code (letters in any case), in the search answer; null when none or more than one. */
export function exactMatch(products: readonly PosCatalogProduct[], code: string): { product: PosCatalogProduct; variant: PosCatalogVariant } | null {
  const wanted = norm(code);
  if (wanted === "") return null;
  const hits: { product: PosCatalogProduct; variant: PosCatalogVariant }[] = [];
  for (const product of products) {
    for (const variant of product.variants) {
      if (norm(variant.barcode) === wanted || norm(variant.sku) === wanted) hits.push({ product, variant });
    }
  }
  return hits.length === 1 ? hits[0]! : null;
}

/**
 * What Enter in the search box does: an exact barcode or SKU adds that variant; a search with exactly one product of one variant adds it too; otherwise the
 * results stay on screen for a tap. A scan that matches nothing says so (a typed search just shows "no results").
 */
export function enterAction(
  products: readonly PosCatalogProduct[],
  code: string,
  scanned: boolean,
): { kind: "add"; product: PosCatalogProduct; variant: PosCatalogVariant } | { kind: "show" } | { kind: "not_found"; message: string } {
  const exact = exactMatch(products, code);
  if (exact) return { kind: "add", ...exact };
  if (products.length === 1 && products[0]!.variants.length === 1) return { kind: "add", product: products[0]!, variant: products[0]!.variants[0]! };
  if (products.length === 0 && scanned) return { kind: "not_found", message: `No product has the code ${code.trim()}.` };
  return { kind: "show" };
}

/** Whether the browser can read barcodes from the camera (the BarcodeDetector API). Feature-detected; a browser without it simply has no camera button. */
export function cameraScanSupported(scope: unknown = typeof window === "undefined" ? undefined : window): boolean {
  if (typeof scope !== "object" || scope === null) return false;
  const w = scope as { BarcodeDetector?: unknown; navigator?: { mediaDevices?: { getUserMedia?: unknown } } };
  return typeof w.BarcodeDetector === "function" && typeof w.navigator?.mediaDevices?.getUserMedia === "function";
}
