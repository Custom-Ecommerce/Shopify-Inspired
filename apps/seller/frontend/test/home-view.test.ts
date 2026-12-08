import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, formatDateTime, formatRs, pakistanToday } from "../lib/format";
import { attentionItems, firstSteps, planAttention, type AttentionNumbers } from "../lib/home-view";
import { stepsOf } from "../lib/order-steps";
import type { PlanUsageData } from "../lib/plan-usage";

// Sprint 15 phase 5 (C2, C3): what the home page says, the one date and money format, and the steps of an order.

const none: AttentionNumbers = { unconfirmed: 0, pending: 0, confirmed: 0, processing: 0, lowStock: 0, unreadMessages: 0, openCarts: 0 };
const some: AttentionNumbers = { unconfirmed: 1, pending: 3, confirmed: 2, processing: 1, lowStock: 4, unreadMessages: 5, openCarts: 1 };

const plan = (over: Partial<PlanUsageData>): PlanUsageData => ({
  plan: { key: "pro", name: "Pro" },
  status: "active",
  subscribedPlanKey: "pro",
  limits: { stores: 3, products: 100, staffSeats: 2, apiKeys: 1, customDomain: true },
  used: { stores: 1, products: 8, staffSeats: 0, apiKeys: 0 },
  periodEnd: null,
  graceUntil: null,
  daysLeft: 20,
  storeLimitOverridden: false,
  fallbackLimits: false,
  ...over,
});

test("a number that is zero or could not be read makes no line", () => {
  assert.deepEqual(attentionItems("owner", none, null), []);
  const unread: AttentionNumbers = { unconfirmed: null, pending: null, confirmed: null, processing: null, lowStock: null, unreadMessages: null, openCarts: null };
  assert.deepEqual(attentionItems("owner", unread, null), []);
});

test("the most urgent comes first, each with its real number and the page that deals with it", () => {
  const items = attentionItems("owner", some, plan({ status: "grace" }));
  assert.deepEqual(items.map((item) => item.key), ["calls", "pending", "pack", "handover", "messages", "stock", "carts", "plan"]);
  assert.equal(items[0]!.text, "1 order is waiting for your confirmation call");
  assert.equal(items[0]!.href, "/orders?confirmation=unconfirmed");
  assert.equal(items[1]!.text, "3 new orders are not confirmed yet");
  assert.equal(items[4]!.text, "5 unread messages from shoppers");
});

test("a role sees only the lines it has a page for", () => {
  assert.deepEqual(attentionItems("cashier", some, plan({ status: "expired" })).map((item) => item.key), ["stock"]);
  assert.deepEqual(attentionItems("support", some, plan({ status: "expired" })).map((item) => item.key), ["calls", "pending", "pack", "handover", "messages"]);
});

test("the plan is mentioned when payment is due or it ends within a week, and not otherwise", () => {
  assert.equal(planAttention(null), null);
  assert.equal(planAttention(plan({ daysLeft: 8 })), null);
  assert.equal(planAttention(plan({ daysLeft: 7 })), "Your Pro plan ends in 7 days");
  assert.equal(planAttention(plan({ status: "trial", daysLeft: 1 })), "Your trial ends in 1 day");
  assert.equal(planAttention(plan({ status: "trial", daysLeft: 0 })), "Your trial ends today");
  assert.equal(planAttention(plan({ status: "none", daysLeft: null })), null);
  assert.equal(planAttention(plan({ status: "expired", daysLeft: null })), "Your plan has expired");
});

test("first steps: a finished one is not listed; the link is offered only for a live store", () => {
  const keys = (input: Parameters<typeof firstSteps>[0]) => firstSteps(input).map((step) => step.key);
  assert.deepEqual(keys({ role: "owner", productCount: 0, activeTheme: "stiletto", live: false }), ["product", "theme"]);
  assert.deepEqual(keys({ role: "owner", productCount: 3, activeTheme: "rang", live: true }), ["share"]);
  assert.deepEqual(keys({ role: "owner", productCount: null, activeTheme: null, live: true }), ["theme", "share"], "an unread count does not claim there are no products");
});

test("dates are written one way, in Pakistan time", () => {
  assert.equal(formatDate("2026-11-30T10:00:00Z"), "30 Nov 2026");
  assert.equal(formatDate("2026-11-30T20:00:00Z"), "1 Dec 2026", "past 7 pm UTC is tomorrow in Pakistan");
  assert.equal(formatDate("2026-11-01"), "1 Nov 2026");
  assert.equal(formatDateTime("2026-11-30T11:05:00Z"), "30 Nov 2026, 4:05 pm");
  assert.equal(formatDateTime("2026-11-29T19:00:00Z"), "30 Nov 2026, 12:00 am");
  assert.equal(formatDate("not a date"), "—");
  assert.equal(pakistanToday(new Date("2026-11-30T20:00:00Z")), "2026-12-01");
  assert.equal(formatRs(4500), "Rs. 4,500");
});

test("an order's steps: what is done, where it is, what is ahead; a cancelled order has none", () => {
  const history = [
    { to: "processing", at: "2026-12-03T00:00:00Z" },
    { to: "confirmed", at: "2026-12-02T00:00:00Z" },
  ];
  const steps = stepsOf("processing", "2026-12-01T00:00:00Z", history);
  assert.deepEqual(steps.map((step) => step.state), ["done", "done", "current", "ahead", "ahead"]);
  assert.deepEqual(steps.map((step) => step.at), ["2026-12-01T00:00:00Z", "2026-12-02T00:00:00Z", "2026-12-03T00:00:00Z", null, null]);
  assert.deepEqual(stepsOf("delivered", "2026-12-01T00:00:00Z", []).map((step) => step.state), ["done", "done", "done", "done", "done"]);
  assert.deepEqual(stepsOf("cancelled", "2026-12-01T00:00:00Z", history), []);
  assert.deepEqual(stepsOf("returned", "2026-12-01T00:00:00Z", history), []);
});
