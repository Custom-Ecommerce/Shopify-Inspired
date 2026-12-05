import { NextRequest } from "next/server";
import { proxyStorePostBody } from "@/lib/store-proxy";

/** POST /api/proxy/stores/:id/pos/shifts/:shiftId/close { countedCash, revision } (Sprint 10, S10-B4): close a shift. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; shiftId: string }> }) {
  const { id, shiftId } = await params;
  return proxyStorePostBody(req, id, `pos/shifts/${encodeURIComponent(shiftId)}/close`, "[proxy store pos shift close]");
}
