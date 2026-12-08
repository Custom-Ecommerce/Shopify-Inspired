import type { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/proxy";
import { sectionKey, type KeyContext } from "@/lib/site-content-proxy";

export const dynamic = "force-dynamic";

/** POST /api/site-content/:key/preview. A link to the real marketing page with the DRAFT content, valid for 15 minutes. */
export async function POST(request: NextRequest, context: KeyContext): Promise<Response> {
  const key = await sectionKey(context);
  if (typeof key !== "string") return key;
  return proxyToBackend(request, "/api/admin/site-content/" + key + "/preview", { method: "POST", body: "{}" });
}
