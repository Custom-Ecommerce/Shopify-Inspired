/**
 * Sprint 15 phase 5 (C2): what the seller's home page says. Everything here is worked out from numbers the page really read: a number that could not be read
 * is null and its line is left out, never shown as zero. Pure: no I/O.
 */
import { bannerNeedsAction, bannerText, type PlanUsageData } from "./plan-usage";
import { roleSeesMenu } from "./role-menu";

/** A plan that ends within this many days is something to act on. */
export const PLAN_WARNING_DAYS = 7;

export interface AttentionNumbers {
  /** Orders waiting for the seller's phone confirmation. */
  unconfirmed: number | null;
  pending: number | null;
  confirmed: number | null;
  processing: number | null;
  lowStock: number | null;
  unreadMessages: number | null;
  openCarts: number | null;
}

export type AttentionKey = "calls" | "pending" | "pack" | "handover" | "messages" | "stock" | "carts" | "plan";

export interface AttentionItem {
  key: AttentionKey;
  text: string;
  /** Store-relative, e.g. "/orders?status=pending". */
  href: string;
  /** The words on the link. */
  action: string;
}

const many = (count: number, one: string, more: string): string => `${count} ${count === 1 ? one : more}`;

/** The plan line, or null when the plan needs nothing. */
export function planAttention(plan: PlanUsageData | null): string | null {
  if (plan === null) return null;
  if (bannerNeedsAction(plan.status)) return bannerText(plan).headline;
  if ((plan.status !== "trial" && plan.status !== "active") || plan.daysLeft === null || plan.daysLeft > PLAN_WARNING_DAYS) return null;
  const what = plan.status === "trial" ? "Your trial" : `Your ${plan.plan.name} plan`;
  return plan.daysLeft === 0 ? `${what} ends today` : `${what} ends in ${many(plan.daysLeft, "day", "days")}`;
}

/** The list, most urgent first. A line shows only for something above zero that this role has a page for. */
export function attentionItems(role: string | null | undefined, numbers: AttentionNumbers, plan: PlanUsageData | null): AttentionItem[] {
  const items: AttentionItem[] = [];
  const add = (page: string, count: number | null, item: (count: number) => AttentionItem) => {
    if (count !== null && count > 0 && roleSeesMenu(role, page)) items.push(item(count));
  };
  add("/orders", numbers.unconfirmed, (n) => ({ key: "calls", text: many(n, "order is waiting for your confirmation call", "orders are waiting for your confirmation call"), href: "/orders?confirmation=unconfirmed", action: "Call and confirm" }));
  add("/orders", numbers.pending, (n) => ({ key: "pending", text: many(n, "new order is not confirmed yet", "new orders are not confirmed yet"), href: "/orders?status=pending", action: "Review" }));
  add("/orders", numbers.confirmed, (n) => ({ key: "pack", text: many(n, "confirmed order to pack", "confirmed orders to pack"), href: "/orders?status=confirmed", action: "Open" }));
  add("/orders", numbers.processing, (n) => ({ key: "handover", text: many(n, "order being packed, to hand to a courier", "orders being packed, to hand to a courier"), href: "/orders?status=processing", action: "Open" }));
  add("/inbox", numbers.unreadMessages, (n) => ({ key: "messages", text: many(n, "unread message from a shopper", "unread messages from shoppers"), href: "/inbox", action: "Read" }));
  add("/inventory", numbers.lowStock, (n) => ({ key: "stock", text: many(n, "product is low on stock", "products are low on stock"), href: "/inventory", action: "Restock" }));
  add("/abandoned-carts", numbers.openCarts, (n) => ({ key: "carts", text: many(n, "cart was left open by a shopper you can message", "carts were left open by shoppers you can message"), href: "/abandoned-carts", action: "Open" }));
  const planText = planAttention(plan);
  if (planText !== null && roleSeesMenu(role, "/billing")) items.push({ key: "plan", text: planText, href: "/billing", action: "See billing" });
  return items;
}

/** The theme every new store starts with. */
export const STARTING_THEME = "stiletto";

export interface FirstStep {
  key: "product" | "theme" | "share";
  title: string;
  detail: string;
}

/**
 * What a store with no orders yet can do next. A finished step is not listed. Sharing the link is only offered for a live store (the link of a store that is not
 * live opens nothing), and it stays until the first order, which is the only sign we have that the link reached someone.
 */
export function firstSteps(input: { role: string | null | undefined; productCount: number | null; activeTheme: string | null | undefined; live: boolean }): FirstStep[] {
  const steps: FirstStep[] = [];
  if (input.productCount === 0 && roleSeesMenu(input.role, "/products")) steps.push({ key: "product", title: "Add your first product", detail: "A name, a price and one photo are enough to start." });
  if ((!input.activeTheme || input.activeTheme === STARTING_THEME) && roleSeesMenu(input.role, "/online-store")) steps.push({ key: "theme", title: "Choose a theme", detail: "Pick how your store looks. You can change it any time." });
  if (input.live) steps.push({ key: "share", title: "Share your store link", detail: "Send it on WhatsApp or put it in your Instagram profile." });
  return steps;
}
