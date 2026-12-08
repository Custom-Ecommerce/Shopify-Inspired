import type { NextRequest } from "next/server";
import { proxyUpload } from "@/lib/proxy";

export const dynamic = "force-dynamic";

/** POST /api/site-content/media. One picture (multipart, field "file"), sent to the image store by the backend. The answer is its address. */
export async function POST(request: NextRequest): Promise<Response> {
  return proxyUpload(request, "/api/admin/site-content/media");
}
