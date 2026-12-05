"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, useCheckoutFlow } from "@markaz/storefront-data/client";
import { boxForField, firstErrorBox, stilettoFieldErrors, toCheckoutValues } from "./checkout-fields";
import type { StilettoCheckoutField, StilettoCheckoutInput, StilettoFieldErrors } from "./checkout-fields";

export type { StilettoCheckoutInput } from "./checkout-fields";

/**
 * Stiletto's checkout form on top of the storefront's theme-neutral checkout view (useCheckoutFlow, S11-B3). The form keeps its own state, which an error never
 * resets; each message goes on the box it is about. Everything about the order itself (quote, totals, code, refusal words, remembering the order) is the shared
 * hook's. Billing address is shown for design parity and is not sent.
 */
export function useStilettoCheckout(shippingCity = "") {
  const router = useRouter();
  const navigate = useCallback((path: string) => router.push(path), [router]);
  const flow = useCheckoutFlow({ shippingCity, navigate });
  const { discountCode } = useCart();
  const [fieldErrors, setFieldErrors] = useState<StilettoFieldErrors>({});
  // Goes up whenever messages appear, so the form can move the shopper to the first one.
  const [focusTick, setFocusTick] = useState(0);

  // A refusal from the server about one field reads the same as the form's own message for it.
  const serverField = flow.serverFieldError;
  const serverBox = serverField ? boxForField(serverField.field) : null;
  useEffect(() => {
    if (serverField === null || serverBox === null) return;
    setFieldErrors((previous) => ({ ...previous, [serverBox]: serverField.message }));
    setFocusTick((tick) => tick + 1);
    // One message per refusal: the failure object is new each time the server refuses.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.failure]);

  const { place } = flow;
  const submit = useMemo(
    () => async (input: StilettoCheckoutInput) => {
      const errors = stilettoFieldErrors(input);
      setFieldErrors(errors);
      if (firstErrorBox(errors) !== null) {
        setFocusTick((tick) => tick + 1);
        return;
      }
      await place(toCheckoutValues(input), input.paymentMethod ?? "cod");
    },
    [place],
  );

  /** Called as the shopper edits a box, so its message goes away once they start to fix it. */
  const clearFieldError = useCallback((field: StilettoCheckoutField) => {
    setFieldErrors((previous) => {
      if (previous[field] === undefined) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }, []);

  // A server field refusal with no Stiletto box (none today) still reaches the banner, as before.
  const orderError = flow.orderError ?? (serverField !== null && serverBox === null && flow.failure !== null ? "Please check your details and try again." : null);

  return {
    blockReason: flow.blockReason,
    cardAvailable: flow.cardAvailable,
    codAvailable: flow.codAvailable,
    subtotal: flow.subtotal,
    deliveryCharges: flow.deliveryCharges,
    delivery: flow.delivery,
    retryDelivery: flow.retryDelivery,
    deliveryCityKnown: flow.deliveryCityKnown,
    discount: flow.discount,
    tax: flow.tax,
    storedCode: discountCode,
    appliedCode: flow.appliedCode,
    codeError: flow.codeError,
    isCheckingCode: flow.isCheckingCode,
    applyCode: flow.applyCode,
    removeCode: flow.removeCode,
    grandTotal: flow.grandTotal,
    lineTotalOf: flow.lineTotalOf,
    isSubmitting: flow.isSubmitting,
    isChecking: flow.isChecking,
    canRetryUnconfirmed: flow.canRetryUnconfirmed,
    orderError,
    fieldErrors,
    focusTick,
    clearFieldError,
    submit,
    noteContact: flow.noteContact,
  };
}
