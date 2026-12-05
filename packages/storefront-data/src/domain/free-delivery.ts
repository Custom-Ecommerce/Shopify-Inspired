import { toMoney } from "./money";
import type { Money } from "./money";

/*
 * S11-B6b: how far a cart is from free delivery. Money arithmetic lives here, not in a theme. The server decides the real charge: this only drives the
 * progress bar, from the store's own threshold and the server's quoted amounts.
 */

export interface FreeDeliveryProgress {
  /** The store's threshold. */
  over: Money;
  /** What is still missing; zero when reached. */
  remaining: Money;
  reached: boolean;
  /** 0 to 100. */
  percent: number;
}

/** `itemsAmount` is the items after any discount, as the server counts them. Null when the store has no free-delivery amount. */
export function freeDeliveryProgress(threshold: number | null | undefined, itemsAmount: number): FreeDeliveryProgress | null {
  if (typeof threshold !== "number" || !Number.isFinite(threshold) || threshold <= 0) return null;
  const amount = Number.isFinite(itemsAmount) ? Math.max(0, itemsAmount) : 0;
  const reached = amount >= threshold;
  return {
    over: toMoney(threshold),
    remaining: toMoney(reached ? 0 : Math.ceil(threshold - amount)),
    reached,
    percent: reached ? 100 : Math.floor((amount / threshold) * 100),
  };
}
