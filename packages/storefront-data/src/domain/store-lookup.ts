/*
 * S11-B9d2: which page a store lookup leads to. A seller backend that cannot be reached is NOT a missing store: "Store Not Found" is only for the backend's own
 * 404. A temporary failure gets a neutral page with a 503, a Retry-After and no caching, so a shopper tries again and a search engine does not drop the store.
 * Pure: the storefront's layout, its route handler and its checks use the same rule.
 */

export type StoreLookupResult = { outcome: "ok" } | { outcome: "not-found" } | { outcome: "unavailable"; status: string } | { outcome: "error" };

/** The address of the temporary-failure page, on the store's own host. */
export const STORE_TEMPORARY_PATH = "/store-temporarily-unavailable";

/** Where a lookup that cannot show the store sends the shopper; null when the store is shown. `pagePath` is the page they asked for. */
export function storeLookupRedirect(result: StoreLookupResult, pagePath: string): string | null {
  if (result.outcome === "ok") return null;
  if (result.outcome === "not-found") return "/store-not-found";
  if (result.outcome === "unavailable") return result.status === "pending" ? "/store-unavailable?state=opening" : "/store-unavailable";
  return STORE_TEMPORARY_PATH + "?to=" + encodeURIComponent(safeReturnPath(pagePath));
}

/** A path of THIS site to come back to: it starts with one slash and cannot name another host. Anything else is the home page. */
export function safeReturnPath(raw: string | null | undefined): string {
  if (typeof raw !== "string" || raw.length > 500) return "/";
  // No second slash or backslash after the first (a browser reads //host and /\host as another site), and no control character or space.
  if (!/^\/(?![/\\])[^\u0000- \u007F\\]*$/.test(raw)) return "/";
  return raw.startsWith(STORE_TEMPORARY_PATH) ? "/" : raw;
}

/** One more try, a moment later, for a failure that may pass. */
export async function withShortRetry<T>(run: () => Promise<T>, isTemporary: (error: unknown) => boolean, wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), delayMs = 400): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isTemporary(error)) throw error;
    await wait(delayMs);
    return run();
  }
}

export const STORE_TEMPORARY_RETRY_AFTER_SECONDS = 30;

const escape = (value: string): string => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The whole neutral page: no store name (it could not be read), no platform branding, one way forward. It needs no script and no other file. */
export function storeTemporaryPageHtml(returnPath: string): string {
  const back = escape(safeReturnPath(returnPath));
  return (
    "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"robots\" content=\"noindex\">" +
    "<title>Temporarily unavailable</title><style>" +
    ":root{color-scheme:light dark}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:Canvas;color:CanvasText}" +
    "main{max-width:28rem;padding:2rem 1.25rem;text-align:center}h1{font-size:1.5rem;margin:0 0 .75rem}p{margin:0 0 1.5rem;line-height:1.5}" +
    "a{display:inline-block;min-height:44px;line-height:44px;padding:0 1.5rem;border:1px solid currentColor;border-radius:.5rem;color:inherit;text-decoration:none}" +
    "</style></head><body><main><h1>Temporarily unavailable</h1><p>This page could not be loaded just now. Please try again in a moment.</p>" +
    "<a href=\"" +
    back +
    "\">Try again</a></main></body></html>"
  );
}
