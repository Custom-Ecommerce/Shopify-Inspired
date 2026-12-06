/* @markaz/storefront:phase2a-flat-hero-stage */
import * as React from "react";

/**
 * What the seller dashboard has today. Sprint 15 phase 1: this replaces a drawn "dashboard" that showed invented orders, revenue and a WhatsApp/courier
 * status. Every line is a real area of the seller dashboard (apps/seller/frontend lib/role-access.ts MENU_CAPABILITY); there are no numbers on purpose.
 */
const DASHBOARD_AREAS: readonly { title: string; detail: string }[] = [
  { title: "Products and categories", detail: "Prices in PKR, photos, stock" },
  { title: "Orders", detail: "Status, courier and tracking, order slips" },
  { title: "Cash on Delivery confirmation", detail: "A WhatsApp message to send, in English and Urdu" },
  { title: "Customers and discounts", detail: "Customer list, discount codes" },
  { title: "Returns and reviews", detail: "Return requests and product reviews" },
  { title: "Analytics and earnings", detail: "Sales reports from your own orders" },
  { title: "Store pages and blog", detail: "Your own pages and articles" },
  { title: "Sell at the counter", detail: "A point-of-sale screen for shop sales" },
];

/** Right column of the hero: a plain list of what the dashboard has. */
export function HeroStage() {
  return (
    <section aria-labelledby="hero-dashboard-heading" className="relative mx-auto w-full max-w-xl overflow-hidden rounded-lg border border-border bg-surface-1 lg:max-w-none">
      <div className="border-b border-border px-5 py-4">
        <h2 id="hero-dashboard-heading" className="text-sm font-medium text-foreground">
          In your seller dashboard
        </h2>
      </div>
      <ul className="divide-y divide-border">
        {DASHBOARD_AREAS.map((area) => (
          <li key={area.title} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <span className="text-sm font-medium text-foreground">{area.title}</span>
            <span className="text-sm text-muted-foreground sm:text-right">{area.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
