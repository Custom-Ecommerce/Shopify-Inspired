import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSiteSectionKey } from "@/lib/contracts";
import { proxyToBackend } from "@/lib/proxy";
import type { SiteSectionKey } from "@markaz/contracts";

/** What the Site content proxy routes share, kept out of the route files (a Next route file exports only its handlers). */

const NO_STORE = { "Cache-Control": "no-store" };

export interface KeyContext {
  params: Promise<{ key: string }>;
}

/** The section key of the address, or a 404 answer. */
export async function sectionKey(context: KeyContext): Promise<SiteSectionKey | Response> {
  const { key } = await context.params;
  if (!isSiteSectionKey(key)) return NextResponse.json({ error: "There is no such section" }, { status: 404, headers: NO_STORE });
  return key;
}

interface Parser<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false; error: { issues: Array<{ path: PropertyKey[]; message: string }> } };
}

/** The JSON body of a request, checked with a contract schema: the data, or a 400 / 422 answer. */
export async function checkedBody<T>(request: NextRequest, schema: Parser<T>): Promise<{ data: T } | Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400, headers: NO_STORE });
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({ path: issue.path.map(String).join(".") || "body", message: issue.message }));
    return NextResponse.json({ error: "Invalid request", issues }, { status: 422, headers: NO_STORE });
  }
  return { data: parsed.data };
}

/** A write of one section: the body is checked here (the backend checks it again), then forwarded to the named backend path. */
export async function forwardSectionWrite<T>(request: NextRequest, context: KeyContext, schema: Parser<T>, suffix: string, method: "PUT" | "POST"): Promise<Response> {
  const key = await sectionKey(context);
  if (typeof key !== "string") return key;
  const body = await checkedBody(request, schema);
  if (body instanceof Response) return body;
  return proxyToBackend(request, "/api/admin/site-content/" + key + suffix, { method, body: JSON.stringify(body.data) });
}
