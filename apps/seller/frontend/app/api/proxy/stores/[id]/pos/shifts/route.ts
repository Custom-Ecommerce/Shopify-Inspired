import { NextRequest } from "next/server";
import { proxyStoreGet, proxyStorePostBody } from "@/lib/store-proxy";

/** GET /api/proxy/stores/:id/pos/shifts (Sprint 10): the shifts the person may see. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStoreGet(req, id, "pos/shifts", "[proxy store pos shifts]");
}

/** POST /api/proxy/stores/:id/pos/shifts { register, startingCash } (Sprint 10, S10-B4): open a shift. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStorePostBody(req, id, "pos/shifts", "[proxy store pos shift open]");
}
