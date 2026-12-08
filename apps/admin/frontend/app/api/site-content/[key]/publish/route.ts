import type { NextRequest } from "next/server";
import { siteRevisionRequestSchema } from "@/lib/contracts";
import { forwardSectionWrite, type KeyContext } from "@/lib/site-content-proxy";

export const dynamic = "force-dynamic";

/** POST /api/site-content/:key/publish ({ revision }). Puts the saved draft live. A banned claim or a missing field is a 422 with the fields. */
export async function POST(request: NextRequest, context: KeyContext): Promise<Response> {
  return forwardSectionWrite(request, context, siteRevisionRequestSchema, "/publish", "POST");
}
