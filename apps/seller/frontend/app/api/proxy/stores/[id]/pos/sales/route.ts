import { NextRequest } from "next/server";
import { proxyStorePosSale, proxyStoreGet } from "@/lib/store-proxy";

/** GET /api/proxy/stores/:id/pos/sales[?shiftId=] (Sprint 10): the recent counter sales the person may see. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStoreGet(req, id, "pos/sales", "[proxy store pos sales]");
}

/** POST /api/proxy/stores/:id/pos/sales (Sprint 10, S10-B4): a counter sale. The browser's Idempotency-Key header is forwarded, so a retry is the same sale. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStorePosSale(req, id);
}
