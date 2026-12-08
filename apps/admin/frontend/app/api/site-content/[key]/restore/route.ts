import type { NextRequest } from "next/server";
import { siteRestoreRequestSchema } from "@/lib/contracts";
import { forwardSectionWrite, type KeyContext } from "@/lib/site-content-proxy";

export const dynamic = "force-dynamic";

/** POST /api/site-content/:key/restore ({ revision, version }). Copies an old published version into the draft; it goes live only when published again. */
export async function POST(request: NextRequest, context: KeyContext): Promise<Response> {
  return forwardSectionWrite(request, context, siteRestoreRequestSchema, "/restore", "POST");
}
