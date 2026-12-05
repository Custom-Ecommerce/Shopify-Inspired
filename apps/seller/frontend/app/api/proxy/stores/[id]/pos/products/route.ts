import { NextRequest } from "next/server";
import { proxyStoreGet } from "@/lib/store-proxy";

/** GET /api/proxy/stores/:id/pos/products?q= (Sprint 10, S10-B4): the counter's product search by barcode, SKU or name. The query string is forwarded. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStoreGet(req, id, "pos/products", "[proxy store pos products]");
}
