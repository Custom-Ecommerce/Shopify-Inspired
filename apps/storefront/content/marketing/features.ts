import type { LucideIcon } from "lucide-react";
import type { MarketingPaymentCopy } from "@/lib/marketing-payments";
import { Smartphone, Banknote, Truck, MessageCircle, Store, Globe } from "lucide-react";

export type PkValueVisualKind = "cod-whatsapp" | "order-flow" | "mobile-store";

export interface PkValueRowItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: readonly string[];
  visual: PkValueVisualKind;
}

/**
 * Sprint 15 phase 1 (truth fix): every line below was checked against the code. Nothing here is sent automatically: the WhatsApp message is a wa.me link
 * the seller opens and sends from their own phone (packages/notifications/src/whatsapp.ts, D-091); there is no courier booking, only courier name,
 * tracking number and link typed on the order; checkout takes Cash on Delivery, and card only while the platform has card checkout switched on (CARD_CHECKOUT_ENABLED plus the Stripe settings) and the seller keeps card on.
 */
export const PK_VALUE_ROWS: readonly PkValueRowItem[] = [
  {
    id: "cod",
    eyebrow: "Cash on Delivery",
    title: "Confirm Cash on Delivery orders before you dispatch",
    description:
      "Many shoppers in Pakistan pay when the parcel arrives, and some of those orders turn out not to be real. For each Cash on Delivery order, Markazify prepares the WhatsApp message for you in English and Urdu. You send it from your own WhatsApp, then note the customer's answer on the order.",
    bullets: [
      "A ready-to-send WhatsApp message in English and Urdu",
      "You record the answer: confirmed, could not reach, or cancelled",
      "Risky orders are flagged (high value, repeat returns, new customer, flagged city) so you can check them first",
    ],
    visual: "cod-whatsapp",
  },
  {
    id: "order-flow",
    eyebrow: "Orders & Delivery",
    title: "Follow every order from one list",
    description:
      "See each order and where it stands. When you hand a parcel to a courier, add the courier name, tracking number and tracking link to the order, and print the order slip.",
    bullets: [
      "Order status from Pending to Delivered, with Cancelled and Returned",
      "Courier name, tracking number and tracking link on each order",
      "Shoppers can look up their order, and get an email when it is dispatched if they gave one",
    ],
    visual: "order-flow",
  },
  {
    id: "mobile",
    eyebrow: "Mobile-First Storefronts",
    title: "Designed for shoppers on phones",
    description:
      "Many shoppers open store links on their phones, from WhatsApp, Instagram, or TikTok. Markazify stores are laid out for small screens, with checkout on one simple screen.",
    bullets: [
      "Clean product pages and thumb-friendly 44px buttons",
      "Checkout built for phone numbers and local city names",
      "Layouts designed for small phone screens, from 360px wide",
    ],
    visual: "mobile-store",
  },
] as const;

/** The seven order statuses the product really has (packages/contracts, STOREFRONT_ORDER_STATUSES), in the order an order moves through them. */
export const ORDER_FLOW_STATUSES = ["Pending", "Confirmed", "Processing", "Dispatched", "Delivered"] as const;

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  /** One short detail line shown under the description. */
  detail: string;
  icon: LucideIcon;
}

/** Features page cards. Ids are stable. Copy stays within what the product really does today (Sprint 15 phase 1). The payments card's wording comes from lib/marketing-payments.ts (it follows the platform's card switch), never typed here. */
export function buildFeatures(payments: MarketingPaymentCopy): FeatureItem[] {
  return [
    {
      id: "cod",
      title: "Confirm Cash on Delivery orders",
      description:
        "Markazify prepares a WhatsApp message in English and Urdu for each Cash on Delivery order. You send it yourself and record whether the customer confirmed.",
      detail: "You send it from your own WhatsApp",
      icon: MessageCircle,
    },
    {
      id: "payments",
      title: "Cash on Delivery and prices in rupees",
      description: payments.featurePaymentsDescription,
      detail: "Prices shown in rupees (Rs)",
      icon: Banknote,
    },
    {
      id: "couriers",
      title: "Courier and tracking details",
      description:
        "Add the courier, tracking number and tracking link to an order when you dispatch it. Shoppers can look their order up.",
      detail: "Courier, tracking number and link on each order",
      icon: Truck,
    },
    {
      id: "mobile",
      title: "Built for phones",
      description:
        "Product pages and checkout are laid out for small screens, so shoppers arriving from WhatsApp, Instagram or TikTok can order easily.",
      detail: "Buttons sized for thumbs (44px)",
      icon: Smartphone,
    },
    {
      id: "catalog",
      title: "Products and orders",
      description: "Add products with prices in PKR, and follow your orders from one dashboard.",
      detail: "Prices in PKR, orders in one list",
      icon: Store,
    },
    {
      id: "domains",
      title: "Subdomain or your own domain",
      description:
        "Start on a free Markazify subdomain. Plans that include a custom domain let you connect your own, such as yourbrand.pk. The pricing page shows which plans do.",
      detail: "Custom domain depends on the plan",
      icon: Globe,
    },
  ];
}
