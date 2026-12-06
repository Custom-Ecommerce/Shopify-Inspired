/**
 * Sprint 15 phase 1 (card wording): the ONE place the marketing site's payment wording is written. The FAQ answer, the "Start receiving orders" step and the features-page
 * payments card all take their sentences from here, so no page types payment wording by hand (the claims guard fails if a marketing file other than this one says "by card",
 * "card payment" or "Stripe").
 *
 * Which of the two states a visitor gets is decided on the server from the platform's card switch (GET /api/storefront/v1/platform-payments, which answers with the check the
 * checkout itself uses, cardPaymentsAvailable in the seller backend's lib/storefront/card-config.ts: CARD_CHECKOUT_ENABLED plus the Stripe settings; lib/platform-payments.ts).
 *   switch off (today): Cash on Delivery only. Card is not mentioned at all.
 *   switch on:          the same sentences gain ONE clause, CARD_CLAUSE. Nothing says card is always available: a seller can still turn it off for their own store, which is
 *                       why the clause says "where your store offers it".
 * Pure: no I/O, so both states are tested on their own (apps/seller/backend/test/marketing-payments.test.ts).
 */

/** The one clause added when the platform takes card. */
export const CARD_CLAUSE = "or by card where your store offers it";

export interface MarketingPaymentCopy {
  /** FAQ "How does Cash on Delivery work?": the answer. */
  faqCashOnDeliveryAnswer: string;
  /** Step 3, "Start receiving orders": the description. */
  stepReceiveOrdersDescription: string;
  /** Features page, the payments card: the description. */
  featurePaymentsDescription: string;
}

const COD_FLOW =
  "For each Cash on Delivery order, Markazify prepares a WhatsApp message in English and Urdu. You send it from your own WhatsApp and note the customer's answer on the order before you dispatch.";

/** `cardCheckout` is whether the platform takes card checkout. Anything but `true` is the Cash on Delivery wording. */
export function marketingPaymentCopy(cardCheckout: boolean): MarketingPaymentCopy {
  const card = cardCheckout === true;
  return {
    faqCashOnDeliveryAnswer: `Cash on Delivery is built in: the shopper pays when the order arrives${card ? `, ${CARD_CLAUSE}` : ""}. ${COD_FLOW}`,
    stepReceiveOrdersDescription: `Your store is ready to sell. Shoppers can order and pay cash on delivery${card ? `, ${CARD_CLAUSE}` : ""}.`,
    featurePaymentsDescription: `Shoppers pay when the order arrives${card ? `, ${CARD_CLAUSE}` : ""}. Your prices and totals are in PKR.`,
  };
}
