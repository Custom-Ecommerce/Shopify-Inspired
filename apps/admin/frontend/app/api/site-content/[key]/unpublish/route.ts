import type { NextRequest } from "next/server";
import { siteRevisionRequestSchema } from "@/lib/contracts";
import { forwardSectionWrite, type KeyContext } from "@/lib/site-content-proxy";

export const dynamic = "force-dynamic";

/** POST /api/site-content/:key/unpublish ({ revision }). Hides the section on the site; the draft and the history stay. */
export async function POST(request: NextRequest, context: KeyContext): Promise<Response> {
  return forwardSectionWrite(request, context, siteRevisionRequestSchema, "/unpublish", "POST");
}
