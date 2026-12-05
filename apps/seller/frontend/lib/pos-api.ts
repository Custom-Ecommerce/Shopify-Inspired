/**
 * Sprint 10 (S10-B4): the counter's calls to the portal proxy. One reader for every answer: the status, the error code and message, and the JSON. A network
 * failure is status 0 (the answer never came: for a sale, the outcome is unknown and the same Idempotency-Key is sent again).
 */

export interface ApiAnswer<T> {
  ok: boolean;
  status: number;
  code: string | null;
  message: string | null;
  field: string | null;
  data: T | null;
}

export async function readAnswer<T>(request: Promise<Response>): Promise<ApiAnswer<T>> {
  let res: Response;
  try {
    res = await request;
  } catch {
    return { ok: false, status: 0, code: null, message: null, field: null, data: null };
  }
  const body = (await res.json().catch(() => null)) as (Record<string, unknown> & T) | null;
  const text = (key: string): string | null => (body && typeof body[key] === "string" ? (body[key] as string) : null);
  return { ok: res.ok, status: res.status, code: text("code"), message: text("error") ?? text("message"), field: text("field"), data: res.ok ? (body as T) : null };
}

export const posPath = (storeId: string, tail: string): string => `/api/proxy/stores/${encodeURIComponent(storeId)}/pos/${tail}`;

export const jsonInit = (method: string, body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
  cache: "no-store",
});
