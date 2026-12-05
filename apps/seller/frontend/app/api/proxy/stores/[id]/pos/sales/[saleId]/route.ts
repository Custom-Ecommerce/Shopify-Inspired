import { NextRequest } from "next/server";
import { proxyStoreGet } from "@/lib/store-proxy";

/** GET /api/proxy/stores/:id/pos/sales/:saleId (Sprint 10, S10-B3): one counter sale, its stored receipt and the WhatsApp share text. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; saleId: string }> }) {
  const { id, saleId } = await params;
  return proxyStoreGet(req, id, `pos/sales/${encodeURIComponent(saleId)}`, "[proxy store pos sale]");
}
