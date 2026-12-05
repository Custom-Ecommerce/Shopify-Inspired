import type { NextRequest } from "next/server";
import { apiError, proxyDelete, proxyGet, proxyPatch, proxyPost, proxyToBackend, ProxyResponseError, type ProxyAuthResult } from "@/lib/proxy";

/** The path id must be the verified active store, as for PATCH /api/proxy/stores/:id. */
export function ownStoreGuard(id: string) {
  return (_req: NextRequest, auth: ProxyAuthResult) =>
    auth.storeId !== id ? apiError(403, "STORE_FORBIDDEN", "You do not have access to this store.") : null;
}

/** GET /api/proxy/stores/:id/<tail> -> the seller backend's GET /api/stores/:id/<tail> (settings, readiness). */
export function proxyStoreGet(req: NextRequest, id: string, tail: string, logScope: string) {
  return proxyGet(req, `/api/stores/${encodeURIComponent(id)}/${tail}`, {
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope,
    guard: ownStoreGuard(id),
  });
}

/** POST /api/proxy/stores/:id/<tail> -> the seller backend's POST /api/stores/:id/<tail> (go-live). No body is forwarded from the browser. */
export function proxyStorePost(req: NextRequest, id: string, tail: string, logScope: string) {
  return proxyPost(req, `/api/stores/${encodeURIComponent(id)}/${tail}`, {
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope,
    guard: ownStoreGuard(id),
    body: () => ({}),
  });
}

/**
 * PATCH /api/proxy/stores/:id/<tail> with the browser's JSON body forwarded as it is (a customer's note and tags, Sprint 5). The
 * backend validates every field; here only "a JSON object" is required. `bindStore` is off: the store comes from the path.
 */
export function proxyStorePatchBody(req: NextRequest, id: string, tail: string, logScope: string) {
  return proxyPatch(req, `/api/stores/${encodeURIComponent(id)}/${tail}`, {
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope,
    guard: ownStoreGuard(id),
    body: (incoming: unknown) => {
      if (typeof incoming !== "object" || incoming === null || Array.isArray(incoming)) {
        throw new ProxyResponseError(apiError(400, "INVALID_BODY", "Expected a JSON object body."));
      }
      return incoming;
    },
  });
}

/**
 * POST /api/proxy/stores/:id/<tail> with the browser's JSON body forwarded as it is (broadcast preview and send). The backend
 * validates every field; here only "a JSON object" is required.
 */
export function proxyStorePostBody(req: NextRequest, id: string, tail: string, logScope: string) {
  return proxyPost(req, `/api/stores/${encodeURIComponent(id)}/${tail}`, {
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope,
    guard: ownStoreGuard(id),
    body: (incoming: unknown) => {
      if (typeof incoming !== "object" || incoming === null || Array.isArray(incoming)) {
        throw new ProxyResponseError(apiError(400, "INVALID_BODY", "Expected a JSON object body."));
      }
      return incoming;
    },
  });
}

/** DELETE /api/proxy/stores/:id/<tail> -> the seller backend's DELETE /api/stores/:id/<tail> (a blocklist entry, Sprint 5). No body. */
export function proxyStoreDelete(req: NextRequest, id: string, tail: string, logScope: string) {
  return proxyDelete(req, `/api/stores/${encodeURIComponent(id)}/${tail}`, {
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope,
    guard: ownStoreGuard(id),
  });
}

/** A JSON object body, or 400: the backend validates every field; here only the shape is checked. */
function objectBody(incoming: unknown): unknown {
  if (typeof incoming !== "object" || incoming === null || Array.isArray(incoming)) {
    throw new ProxyResponseError(apiError(400, "INVALID_BODY", "Expected a JSON object body."));
  }
  return incoming;
}

/** An Idempotency-Key the backend accepts (8 to 128 letters, digits, - or _); anything else is not forwarded and the backend answers 400. */
export function forwardedIdempotencyKey(value: string | null): Record<string, string> {
  const key = (value ?? "").trim();
  return /^[A-Za-z0-9_-]{8,128}$/.test(key) ? { "Idempotency-Key": key } : {};
}

/**
 * POST /api/proxy/stores/:id/pos/sales (Sprint 10, S10-B4): the counter sale, with the browser's Idempotency-Key forwarded (one key per finish attempt, the
 * same key on a retry), so a double click or a lost answer never makes two sales.
 */
export function proxyStorePosSale(req: NextRequest, id: string) {
  return proxyPost(req, `/api/stores/${encodeURIComponent(id)}/pos/sales`, {
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope: "[proxy store pos sale]",
    guard: ownStoreGuard(id),
    headers: forwardedIdempotencyKey(req.headers.get("idempotency-key")),
    body: objectBody,
  });
}

/** PUT /api/proxy/stores/:id/<tail> with the browser's JSON body (the manager PIN, Sprint 10). Nothing of the body is logged. */
export function proxyStorePutBody(req: NextRequest, id: string, tail: string, logScope: string) {
  return proxyToBackend(req, {
    path: `/api/stores/${encodeURIComponent(id)}/${tail}`,
    method: "PUT",
    auth: "dashboard",
    storeScope: "required",
    bindStore: false,
    logScope,
    guard: ownStoreGuard(id),
    body: objectBody,
  });
}
