import { NextRequest } from "next/server";
import { proxyStorePostBody } from "@/lib/store-proxy";

/** POST /api/proxy/stores/:id/pos/sales/:saleId/refunds (Sprint 10): a counter refund with a manager approval. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; saleId: string }> }) {
  const { id, saleId } = await params;
  return proxyStorePostBody(req, id, `pos/sales/${encodeURIComponent(saleId)}/refunds`, "[proxy store pos refund]");
}
