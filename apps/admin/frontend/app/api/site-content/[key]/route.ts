import type { NextRequest } from "next/server";
import { siteSaveRequestSchema } from "@/lib/contracts";
import { proxyToBackend } from "@/lib/proxy";
import { forwardSectionWrite, sectionKey, type KeyContext } from "@/lib/site-content-proxy";

export const dynamic = "force-dynamic";

/** GET /api/site-content/:key. One section: what the editor opens with, what is live, the problems that block publishing, the versions. */
export async function GET(request: NextRequest, context: KeyContext): Promise<Response> {
  const key = await sectionKey(context);
  if (typeof key !== "string") return key;
  return proxyToBackend(request, "/api/admin/site-content/" + key);
}

/** PUT /api/site-content/:key. Saves the draft ({ revision, content }). A revision that is no longer the stored one is a 409. */
export async function PUT(request: NextRequest, context: KeyContext): Promise<Response> {
  return forwardSectionWrite(request, context, siteSaveRequestSchema, "", "PUT");
}
