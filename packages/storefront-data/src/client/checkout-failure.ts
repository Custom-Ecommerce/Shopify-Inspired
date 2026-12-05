import { CHECKOUT_FIELDS } from "../domain/checkout";
import type { CheckoutField } from "../domain/checkout";
import { OrderRejectedError, OrderUnconfirmedError } from "../transport/errors";
import type { OrderRejection } from "../transport/types";

/**
 * Why checkout failed. Typed so a theme can say exactly what to fix. productTitle is filled from the cart
 * when the server names a product that is in it, so the copy can name the item.
 */
export type CheckoutFailure =
  | { kind: "empty_cart" }
  | { kind: "out_of_stock"; productId: string | null; productTitle: string | null }
  | { kind: "unknown_product"; productId: string | null; productTitle: string | null }
  | { kind: "invalid_quantity"; productId: string | null; productTitle: string | null }
  | { kind: "payment_method_unavailable" }
  | { kind: "idempotency_conflict" }
  | { kind: "rate_limited"; retryAfterSeconds: number | null }
  | { kind: "invalid_request"; message: string }
  | { kind: "store_inactive" }
  /** The discount code cannot be used. No order was placed. message is written for the shopper. */
  | { kind: "discount_rejected"; reason: string; message: string }
  /** Stripe could not start the payment and the order was cancelled. A new attempt is a new order. */
  | { kind: "payment_not_started"; message: string }
  /** The store cannot take this order (Sprint 5 EP-11.US02). message is neutral and written for the shopper. */
  | { kind: "contact_blocked"; message: string }
  | { kind: "unavailable" }
  /** No clear answer even after checking with the same key. Trying again cannot place a second order (CO-03). */
  | { kind: "unconfirmed" };

type CartLineRef = { productId: string; title: string };

/** The cart's title for a product the server named, when the shopper still has it in the cart. */
export function cartTitle(lines: readonly CartLineRef[], productId: string | undefined): string | null {
  if (productId === undefined) return null;
  return lines.find((line) => line.productId === productId)?.title ?? null;
}

/**
 * The server's refusal of one of the form's fields, or null when the failure is about something else. The server words
 * it as "customer.phone: Enter a valid...", so this is what lets a theme put the message beside the right box.
 */
export function checkoutServerFieldError(failure: CheckoutFailure | null): { field: CheckoutField; message: string } | null {
  if (failure === null || failure.kind !== "invalid_request") return null;
  const match = /^customer\.(\w+):\s*(.+)$/.exec(failure.message.trim());
  if (match === null) return null;
  const field = CHECKOUT_FIELDS.find((name) => name === match[1]);
  if (field === undefined) return null;
  const text = match[2] ?? "";
  return { field, message: text.charAt(0).toUpperCase() + text.slice(1) };
}

/** A refusal whose message is written for developers ("lines.0.qty: ...") and so is not shown as it stands. */
const TECHNICAL_MESSAGE = /^[\w.]+:\s/;

/**
 * Sprint 11 (S11-B3, FIX NOW A): the banner sentence for a checkout failure, theme-neutral (it used to be Stiletto's own). Every theme shows the same words.
 */
export function checkoutFailureMessage(f: CheckoutFailure): string {
  switch (f.kind) {
    case "empty_cart":
      return "Your cart is empty!";
    case "out_of_stock":
      return (f.productTitle ?? "An item in your cart") + " is out of stock. Please remove it and try again.";
    case "unknown_product":
      return (f.productTitle ?? "An item in your cart") + " is no longer available. Please remove it and try again.";
    case "invalid_quantity":
      return "One of the quantities in your cart is not valid.";
    case "rate_limited":
      return "Too many attempts. Please wait a moment and try again.";
    case "store_inactive":
      return "This store is not taking orders right now.";
    case "invalid_request":
      return TECHNICAL_MESSAGE.test(f.message) ? "Please check your details and try again." : f.message;
    case "payment_method_unavailable":
      return "Cash on delivery is not available for this store.";
    case "payment_not_started":
    // Sprint 5 EP-11.US02: the server's neutral sentence is shown as it is.
    case "contact_blocked":
      return f.message;
    case "unconfirmed":
      return "We could not confirm your order. Please try again; you will not be charged twice.";
    // discount_rejected is shown beside the code box (useCheckoutFlow's codeError), never in the banner.
    case "idempotency_conflict":
    case "unavailable":
    default:
      return "Could not place order. Please try again.";
  }
}

/**
 * Turns a thrown error into the failure the UI shows. Only refusals carry a reason. Anything else (network,
 * timeout, a backend bug) is "unavailable". The switch is exhaustive: a rejection code added to
 * OrderRejection without a case here does not compile.
 */
export function toCheckoutFailure(error: unknown, lines: readonly CartLineRef[]): CheckoutFailure {
  if (error instanceof OrderUnconfirmedError) return { kind: "unconfirmed" };
  if (!(error instanceof OrderRejectedError)) return { kind: "unavailable" };
  const rejection: OrderRejection = error.rejection;
  switch (rejection.code) {
    case "empty_order":
      return { kind: "empty_cart" };
    case "out_of_stock":
      return {
        kind: "out_of_stock",
        productId: rejection.productId ?? null,
        productTitle: cartTitle(lines, rejection.productId),
      };
    // A variant gone from the catalog, or a product no longer for sale, reads to a shopper like a product gone from it,
    // so themes need no new case.
    case "variant_required":
    case "unknown_variant":
    case "product_unavailable":
    case "unknown_product":
      return {
        kind: "unknown_product",
        productId: rejection.productId ?? null,
        productTitle: cartTitle(lines, rejection.productId),
      };
    case "invalid_quantity":
      return {
        kind: "invalid_quantity",
        productId: rejection.productId ?? null,
        productTitle: cartTitle(lines, rejection.productId),
      };
    case "payment_method_unavailable":
      return { kind: "payment_method_unavailable" };
    case "idempotency_conflict":
      return { kind: "idempotency_conflict" };
    case "rate_limited":
      return { kind: "rate_limited", retryAfterSeconds: rejection.retryAfterSeconds };
    case "invalid_request":
      return { kind: "invalid_request", message: rejection.message };
    case "store_inactive":
      return { kind: "store_inactive" };
    case "discount_rejected":
      return { kind: "discount_rejected", reason: rejection.reason, message: rejection.message };
    case "payment_not_started":
      return { kind: "payment_not_started", message: rejection.message };
    case "contact_blocked":
      return { kind: "contact_blocked", message: rejection.message };
    default: {
      const unhandled: never = rejection;
      void unhandled;
      return { kind: "unavailable" };
    }
  }
}
