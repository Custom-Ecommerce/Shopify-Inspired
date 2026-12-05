import { NextRequest } from "next/server";
import { proxyStorePutBody } from "@/lib/store-proxy";

/** PUT /api/proxy/stores/:id/pos/pin { pin } (Sprint 10, S10-B4): the signed-in owner or manager sets their own manager PIN. Nothing is logged or kept here. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyStorePutBody(req, id, "pos/pin", "[proxy store pos pin]");
}
