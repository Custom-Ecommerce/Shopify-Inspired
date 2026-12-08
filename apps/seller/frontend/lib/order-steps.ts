/** Sprint 15 phase 5 (C3): the five steps of an order's way, from the status it has and the changes recorded on it. Pure: no I/O. */
export const ORDER_STEPS = ["pending", "confirmed", "processing", "dispatched", "delivered"] as const;
export type OrderStepStatus = (typeof ORDER_STEPS)[number];

export interface OrderStep {
  status: OrderStepStatus;
  state: "done" | "current" | "ahead";
  /** When the order reached this step, only when that was recorded. */
  at: string | null;
}

/** Empty for a status that is not on the way (cancelled, returned, unknown). A delivered order has every step done. */
export function stepsOf(status: string, createdAt: string, history: ReadonlyArray<{ to: string; at: string }>): OrderStep[] {
  const index = (ORDER_STEPS as readonly string[]).indexOf(status);
  if (index < 0) return [];
  const last = ORDER_STEPS.length - 1;
  return ORDER_STEPS.map((step, at) => ({
    status: step,
    state: at < index || index === last ? "done" : at === index ? "current" : "ahead",
    // The history is newest first, so the first match is the latest time the order got there.
    at: at > index ? null : step === "pending" ? createdAt : history.find((entry) => entry.to === step)?.at ?? null,
  }));
}
