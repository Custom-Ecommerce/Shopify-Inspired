/*
 * Sprint 11 (S11-B3, FIX NOW A): what a tab keeps about the order it placed, theme-neutral (it used to live in Stiletto's adapters). Only the order number and
 * its access token: no name, phone or address. sessionStorage goes when the tab closes. Every theme uses this one copy.
 */

/** The key every theme writes. */
export const LAST_ORDER_KEY = "markaz:last-order:v1";
/** Read once so a tab that placed its order just before this change still finds it; never written again. */
const PREVIOUS_KEY = "stiletto:last-order:v2";
/** What the oldest version kept, which held a phone number. Removed on sight. */
const UNSAFE_OLD_KEY = "stiletto:last-order";

export interface LastOrder {
  orderId: string;
  /** Lets this tab read the order back. Null when the server has no secret configured. */
  accessToken: string | null;
}

const storage = (): Storage | null => {
  try {
    window.sessionStorage.removeItem(UNSAFE_OLD_KEY);
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export function rememberLastOrder(order: LastOrder): void {
  try {
    storage()?.setItem(LAST_ORDER_KEY, JSON.stringify({ orderId: order.orderId, accessToken: order.accessToken }));
  } catch {
    /* not kept: the order page then asks for the order number and phone */
  }
}

function parse(raw: string | null | undefined, orderId: string): LastOrder | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LastOrder>;
    if (parsed.orderId !== orderId) return null;
    return { orderId, accessToken: typeof parsed.accessToken === "string" ? parsed.accessToken : null };
  } catch {
    return null;
  }
}

/** The order this tab placed, if it is this one. */
export function readLastOrder(orderId: string): LastOrder | null {
  try {
    const tab = storage();
    if (!tab) return null;
    return parse(tab.getItem(LAST_ORDER_KEY), orderId) ?? parse(tab.getItem(PREVIOUS_KEY), orderId);
  } catch {
    return null;
  }
}
