import { NextRequest } from "next/server";
import { proxyStorePostBody } from "@/lib/store-proxy";

/** POST /api/proxy/stores/:id/pos/sales/:saleId/void (Sprint 10): the same-day void with a manager approval and a reason. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; saleId: string }> }) {
  const { id, saleId } = await params;
  return proxyStorePostBody(req, id, `pos/sales/${encodeURIComponent(saleId)}/void`, "[proxy store pos void]");
}
