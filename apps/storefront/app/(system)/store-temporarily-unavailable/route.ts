import { STORE_TEMPORARY_RETRY_AFTER_SECONDS, safeReturnPath, storeTemporaryPageHtml } from "@markaz/storefront-data";

export const dynamic = "force-dynamic";

/**
 * S11-B9d2: the seller backend could not be reached. A 503 that nothing keeps, with a button back to the page the shopper asked for. Never "Store Not
 * Found": that is only for the backend's own 404. The tenant layout redirects here (an app-router page cannot set a status of its own).
 */
export function GET(request: Request): Response {
  const to = safeReturnPath(new URL(request.url).searchParams.get("to"));
  return new Response(storeTemporaryPageHtml(to), {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "retry-after": String(STORE_TEMPORARY_RETRY_AFTER_SECONDS),
      "x-robots-tag": "noindex",
    },
  });
}
