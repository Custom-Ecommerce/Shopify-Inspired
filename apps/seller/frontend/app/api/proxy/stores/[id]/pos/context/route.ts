import { NextRequest } from "next/server";
import { proxyStoreGet } from "@/lib/store-proxy";

/** GET /api/proxy/stores/:id/pos/context (Sprint 10, S10-B4): what the counter screen needs (receipt name, tax, discount limit, approvers, the open shift). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStoreGet(req, id, "pos/context", "[proxy store pos context]");
}
