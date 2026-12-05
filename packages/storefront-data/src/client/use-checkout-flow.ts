"use client";

import { useCallback, useEffect, useState } from "react";
import { checkoutBlockReason } from "../view-models/cart-quote";
import { checkoutDeliveryOf, quoteCityOf } from "../domain/checkout";
import type { CheckoutDelivery, CheckoutField, CheckoutValues } from "../domain/checkout";
import type { PaymentMethod } from "../transport/types";
import { storePaths } from "../view-models/paths";
import type { TaxLineVM } from "../view-models/tax-line";
import { toMoney } from "../domain/money";
import type { Money } from "../domain/money";
import { checkoutFailureMessage, checkoutServerFieldError } from "./checkout-failure";
import type { CheckoutFailure } from "./checkout-failure";
import { useCardAvailable, useCodAvailable } from "./context";
import { rememberLastOrder } from "./last-order";
import { useCart } from "./use-cart";
import { useCartQuote } from "./use-cart-quote";
import { useCheckout } from "./use-checkout";

/*
 * Sprint 11 (S11-B3, EP-35.US02.T04, FIX NOW A): the theme-neutral checkout view. It used to be Stiletto's own (adapters/checkout.ts). A theme keeps only its form
 * (its boxes, its own first/last name split, its focus handling) and calls this for everything a shopper's order depends on: the server's quote for the city,
 * the totals and line totals the server worked out, the discount code, the refusal words, remembering the order for the confirmation page and moving on.
 * Nothing here calculates a price, a tax or a delivery charge: they all come from the server's quote.
 */

/** How long the quote waits after the shopper stops typing the city, so each letter is not a request. */
export const QUOTE_CITY_DEBOUNCE_MS = 600;

export interface UseCheckoutFlowOptions {
  /** The shipping city typed so far. The quote follows it once it has two characters and the shopper paused. */
  shippingCity?: string;
  /** Moves to a store path (the order page). A theme passes its router's push. A card payment leaves the site with window.location instead. */
  navigate: (path: string) => void;
}

export interface UseCheckoutFlowResult {
  /** Why the order cannot be placed as it stands, for the button. */
  blockReason: string | null;
  cardAvailable: boolean;
  codAvailable: boolean;
  subtotal: number;
  deliveryCharges: number;
  /** S11-B9d1: false until the server has priced the cart (and when it cannot). Then deliveryCharges is not known, so a theme must not call it free. */
  deliveryPriced: boolean;
  /**
   * S11-B9d2 (money safety): "ready" only when the server has priced the cart for the city now typed. "working" and "failed": delivery and the total are
   * not known, so a theme shows neither amount, switches "Place order" off and says why (checkoutDeliveryNote); "failed" offers retryDelivery.
   */
  delivery: CheckoutDelivery;
  retryDelivery: () => void;
  /** True while the delivery charge is for a city the shopper has not given yet (the store's default rate). */
  deliveryCityKnown: boolean;
  discount: number;
  /** The tax line as the server quoted it; null when the store has no tax or there is no quote yet. */
  tax: TaxLineVM | null;
  /** What the shopper entered, accepted or not. */
  storedCode: string | null;
  /** The code the server has accepted. */
  appliedCode: string | null;
  codeError: string | null;
  isCheckingCode: boolean;
  applyCode: (code: string | null) => void;
  removeCode: () => void;
  grandTotal: number;
  /** The server's total for a line, or null when it has none: not answered yet, or the line cannot be bought. */
  lineTotalOf: (productId: string | undefined, variantId: string | undefined) => number | null;
  isSubmitting: boolean;
  isChecking: boolean;
  /** The retry reuses the same order and so the same idempotency key. */
  canRetryUnconfirmed: boolean;
  /** The raw failure, for a theme that words something itself. */
  failure: CheckoutFailure | null;
  /** The server's refusal of one stored field ("phone", "city", ...), so the theme can put it beside its own box; null otherwise. */
  serverFieldError: { field: CheckoutField; message: string } | null;
  /** The banner sentence: null when there is none, or when the refusal belongs beside a box or the discount code. */
  orderError: string | null;
  /** Places the order with values the theme has already checked with validateCheckout. */
  place: (values: CheckoutValues, paymentMethod?: PaymentMethod) => Promise<void>;
  /** Sprint 5 EP-28: the phone and email typed so far, so the cart is kept for the seller once the phone is valid. */
  noteContact: (contact: { phone: string; email?: string }) => void;
  /** S11-B6: the same amounts as view-model Money, so a theme shows `.formatted` and never builds a rupee string itself. */
  money: { subtotal: Money; deliveryCharges: Money; discount: Money; grandTotal: Money };
  /** The server's line total as Money, or null (see lineTotalOf). */
  lineTotalMoneyOf: (productId: string | undefined, variantId: string | undefined) => Money | null;
}

export function useCheckoutFlow({ shippingCity = "", navigate }: UseCheckoutFlowOptions): UseCheckoutFlowResult {
  const { isEmpty, lines, discountCode, setDiscountCode } = useCart();
  const [quotedCity, setQuotedCity] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuotedCity(quoteCityOf(shippingCity)), QUOTE_CITY_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [shippingCity]);
  const { quote, status: quoteStatus, retry: retryDelivery } = useCartQuote({ city: quotedCity });
  const checkout = useCheckout();
  // A refused code stops showing as soon as the shopper changes or removes it.
  const [dismissedFailure, setDismissedFailure] = useState<CheckoutFailure | null>(null);
  const cardAvailable = useCardAvailable();
  const codAvailable = useCodAvailable();

  // Only the server's prices are shown once it has answered. The cart's own prices can be older than the catalog.
  const priced = !isEmpty && quote !== null ? quote : null;
  const delivery = checkoutDeliveryOf({ status: quoteStatus, hasQuote: priced !== null, quotedCity, typedCity: shippingCity });

  const lineTotalOf = useCallback(
    (productId: string | undefined, variantId: string | undefined): number | null => {
      const match = priced?.lines.find(
        (line) => line.productId.toLowerCase() === productId?.toLowerCase() && line.variantId?.toLowerCase() === variantId?.toLowerCase(),
      );
      return match?.lineTotal?.amount ?? null;
    },
    [priced],
  );

  useEffect(() => {
    if (checkout.status === "success" && checkout.orderId) {
      rememberLastOrder({ orderId: checkout.orderId, accessToken: checkout.accessToken });
      if (checkout.checkoutUrl) window.location.assign(checkout.checkoutUrl);
      else navigate(storePaths.order(checkout.orderId));
    }
    // navigate is the theme's router call; a new function identity must not move the shopper twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkout.status, checkout.orderId, checkout.checkoutUrl, checkout.accessToken]);

  const place = useCallback(
    async (values: CheckoutValues, paymentMethod: PaymentMethod = "cod") => {
      // S11-B9d2: never an order while the shopper has not been shown what it costs (a button that is switched off, and this).
      if (delivery !== "ready") return;
      await checkout.submit(values, { paymentMethod });
    },
    [checkout, delivery],
  );

  const applyCode = useCallback(
    (code: string | null) => {
      setDismissedFailure(checkout.failure);
      setDiscountCode(code);
    },
    [checkout.failure, setDiscountCode],
  );
  const removeCode = useCallback(() => applyCode(null), [applyCode]);

  const lineTotalMoneyOf = useCallback(
    (productId: string | undefined, variantId: string | undefined): Money | null => {
      const amount = lineTotalOf(productId, variantId);
      return amount === null ? null : toMoney(amount);
    },
    [lineTotalOf],
  );
  const subtotal = priced ? priced.subtotal.amount : checkout.subtotal.amount;
  const deliveryCharges = priced ? priced.deliveryCharges.amount : 0;
  const discount = priced ? priced.discount.amount : 0;
  const grandTotal = priced ? priced.total.amount : checkout.subtotal.amount;

  const serverFieldError = checkoutServerFieldError(checkout.failure);
  const refusedAtOrder = checkout.failure?.kind === "discount_rejected" && checkout.failure !== dismissedFailure ? checkout.failure.message : null;
  const codeError = discountCode === null ? null : (priced?.discountError ?? refusedAtOrder);
  // A refusal shown beside its box, or beside the code, is not repeated in the banner.
  const orderError = checkout.failure && serverFieldError === null && checkout.failure.kind !== "discount_rejected" ? checkoutFailureMessage(checkout.failure) : null;

  return {
    blockReason: priced ? checkoutBlockReason(lines, priced) : null,
    cardAvailable,
    codAvailable,
    subtotal,
    deliveryCharges,
    deliveryPriced: delivery === "ready",
    delivery,
    retryDelivery,
    deliveryCityKnown: quotedCity !== "",
    discount,
    // Sprint 8 (S8-B1): the store's tax as the server worked it out (never calculated here).
    tax: priced ? priced.tax : null,
    storedCode: discountCode,
    appliedCode: priced?.discountCode ?? null,
    codeError,
    isCheckingCode: quoteStatus === "loading" && discountCode !== null,
    applyCode,
    removeCode,
    grandTotal,
    lineTotalOf,
    isSubmitting: checkout.status === "submitting" || checkout.status === "success",
    isChecking: checkout.isChecking,
    canRetryUnconfirmed: checkout.failure?.kind === "unconfirmed",
    failure: checkout.failure,
    serverFieldError,
    orderError,
    place,
    noteContact: checkout.noteContact,
    money: { subtotal: toMoney(subtotal), deliveryCharges: toMoney(deliveryCharges), discount: toMoney(discount), grandTotal: toMoney(grandTotal) },
    lineTotalMoneyOf,
  };
}
