"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toCartQuoteVM } from "../view-models/cart-quote";
import type { CartQuoteVM } from "../view-models/cart-quote";
import { useOrderTransport } from "./context";
import { useCart } from "./use-cart";

export type CartQuoteStatus = "idle" | "loading" | "ready" | "unavailable";

export interface UseCartQuoteResult {
  status: CartQuoteStatus;
  /** The server's priced view of the cart. Null until it has answered, and when it cannot. */
  quote: CartQuoteVM | null;
  /** S11-B9d2: asks again (after a failure). */
  retry: () => void;
}

/**
 * Asks the server to price the cart whenever its lines change, so stock and totals come from the source. The cart keeps
 * working when the quote cannot be had: checkout validates again when the order is placed.
 */
export function useCartQuote(options: { enabled?: boolean; city?: string | null } = {}): UseCartQuoteResult {
  const enabled = options.enabled ?? true;
  // Sprint 4 EP-04.US02: the shipping city, so the quote uses the store's rate for it. Blank counts as no city.
  const city = options.city?.trim() ? options.city.trim() : null;
  const transport = useOrderTransport();
  const { lines, isHydrated, discountCode } = useCart();
  const requested = useMemo(
    () => lines.map((line) => ({ productId: line.productId, variantId: line.variantId, qty: line.qty })),
    [lines],
  );
  // Keyed on the serialised lines and code, so an unchanged cart is not quoted again.
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const key = JSON.stringify([requested, discountCode, city, attempt]);
  // `of` is the key the answer belongs to: until the new answer is in, an old one never reads as ready.
  const [state, setState] = useState<Omit<UseCartQuoteResult, "retry"> & { of: string }>({ status: "idle", quote: null, of: "" });

  useEffect(() => {
    if (!isHydrated || !enabled) return;
    if (requested.length === 0) {
      setState({ status: "ready", quote: null, of: key });
      return;
    }
    let current = true;
    setState((previous) => ({ status: "loading", quote: previous.quote, of: key }));
    transport.quoteCart({ lines: requested, discountCode, city }).then(
      (quote) => {
        if (current) setState({ status: "ready", quote: toCartQuoteVM(quote), of: key });
      },
      () => {
        if (current) setState({ status: "unavailable", quote: null, of: key });
      },
    );
    return () => {
      current = false;
    };
    // `requested` is read through `key`, which is its serialised form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, isHydrated, transport, enabled]);

  const status: CartQuoteStatus = state.of === key || state.status === "idle" ? state.status : "loading";
  return { status, quote: state.quote, retry };
}
