import type { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";

/** GET /api/site-content. Every section of the marketing site with where it stands. No query parameter is forwarded. */
export async function GET(request: NextRequest): Promise<Response> {
  return proxyToBackend(request, "/api/admin/site-content");
}
