import type { NextRequest } from 'next/server';
import type { PosRefundRequest } from '@markaz/contracts';
import { posRefundRequestSchema } from '@/lib/contracts';
import { handleRouteError } from '@/lib/http';
import { refundSale } from '@/lib/pos-sales';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/stores/:id/pos/sales/:saleId/refunds  { items: [{ productId, variantId, quantity, restock? }], method, reason?, approval } (Sprint 10,
 * EP-34.US03.T03). Capability pos.sell; the manager PIN approves. Goes through the return flow: the amount is the return's cap (discount and tax share),
 * the server's. Stock goes back for the lines marked restock; a cash refund comes out of the requester's open shift. Commission stays zero.
 *
 *   201 { refund, amount, sale, receipt }   400 { field }   401   403 PIN_INVALID   404 POS_SALE_NOT_FOUND
 *   409 POS_REFUND_INVALID | POS_SALE_CHANGED | SHIFT_NOT_OPEN | PIN_NOT_SET   422 POS_REFUND_INVALID { field }   429 PIN_LOCKED
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string; saleId: string }> }): Promise<Response> {
  try {
    const { id, saleId } = await context.params;
    const { storeId, actor, body } = await prepareTeamRoute<PosRefundRequest>(request, id, posRefundRequestSchema, 'pos.sell');
    return json(await refundSale(storeId, actor, saleId, body), 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
