import type { Analytics, AnalyticsFunnel, AnalyticsFunnelStep, AnalyticsPeriod } from "@markaz/contracts/analytics";

/**
 * Sprint 8 (S8-B7, D-118): the analytics page's words and small sums. Pure: no I/O. The funnel numbers are counters, not unique people, and the page says so.
 */

export const PERIODS: readonly AnalyticsPeriod[] = ["7d", "30d", "90d"];
export const PERIOD_LABELS: Record<AnalyticsPeriod, string> = { "7d": "7 days", "30d": "30 days", "90d": "90 days" };

export const STEP_LABELS: Record<AnalyticsFunnelStep, string> = {
  visits: "Visits",
  productViews: "Product views",
  addToCart: "Added to cart",
  checkoutStarts: "Started checkout",
  orders: "Orders",
};

export const COUNTERS_NOTE = "These count actions, not people. One visit is one browser session; one visitor can view many products or order twice.";
export const NO_VISITS_TITLE = "No visits yet";
export const NO_VISITS_TEXT = "Visits appear here after shoppers open your live store.";
export const NO_SALES_TITLE = "No sales in this period";
export const NO_SALES_TEXT = "Revenue appears here once orders come in.";
export const NO_ORDERS_TITLE = "No orders in this period";
export const NO_ORDERS_TEXT = "Orders by status appear here once orders come in.";
/** Below this many counted visits a conversion rate says nothing: it is not shown. */
export const MIN_VISITS_FOR_RATE = 20;
export const NOT_ALLOWED_TEXT = "Only the store owner and managers can see analytics.";

export const hasVisits = (data: Pick<Analytics, "traffic" | "funnel">): boolean =>
  data.traffic.some((day) => day.visits > 0) || data.funnel.steps.some((step) => step.count > 0);

export const percentText = (value: number): string => `${Number.isInteger(value) ? value : value.toFixed(1)}%`;

/** "1 order", "2 orders". */
export const countText = (count: number, one: string, many: string = one + "s"): string => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

export interface FunnelBar {
  key: AnalyticsFunnelStep;
  label: string;
  count: number;
  /** The width of the bar, 0 to 100: the share of the largest step, so a bar is never empty beside a count that is not zero. */
  width: number;
  note: string;
}

/**
 * Sprint 15 phase 1: a step can be larger than the one before it (the early steps are counters, not people: a visitor can add to the cart twice, an order can
 * come without a counted visit). The page then says so in words, and never prints a percentage that cannot be true ("100% of the step before" beside a bigger number).
 */
export function funnelBars(funnel: AnalyticsFunnel): FunnelBar[] {
  const largest = Math.max(1, ...funnel.steps.map((step) => step.count));
  return funnel.steps.map((step, index) => {
    const before = index === 0 ? null : funnel.steps[index - 1]!.count;
    let note: string;
    if (before === null) note = "Start";
    else if (step.count > before) note = "More than the step before (these are counts, not people)";
    else if (before === 0) note = "Nothing in the step before";
    else note = `${percentText(step.fromPrevious ?? 0)} of the step before`;
    return { key: step.key, label: STEP_LABELS[step.key], count: step.count, width: Math.round((step.count / largest) * 100), note };
  });
}

/** True when some step is larger than the one before it, so the funnel is not a clean narrowing and no conversion rate can be quoted from it. */
export const funnelIsUneven = (funnel: Pick<AnalyticsFunnel, "steps">): boolean => funnel.steps.some((step, index) => index > 0 && step.count > funnel.steps[index - 1]!.count);

/** The line under "From visit to order": the conversion rate only when it means something, else why there is none. */
export function overallText(funnel: Pick<AnalyticsFunnel, "overall" | "steps">): string {
  const visits = funnel.steps[0]?.count ?? 0;
  if (visits < MIN_VISITS_FOR_RATE) return `${countText(visits, "visit")} counted so far: too few for a conversion rate.`;
  if (funnelIsUneven(funnel)) return "Some steps are larger than the step before them, so no conversion rate is shown.";
  return `${percentText(funnel.overall)} of visits ended in an order`;
}

export const shortDay = (date: string): string => date.slice(5);

/** The config of the "Orders by Status" chart: one entry per status, so the legend names each slice (not the value it counts). */
export function statusLegendConfig(statuses: readonly string[]): Record<string, { label: string }> {
  return Object.fromEntries([...statuses.map((status) => [status, { label: status.charAt(0).toUpperCase() + status.slice(1) }]), ["value", { label: "Orders" }]]);
}
