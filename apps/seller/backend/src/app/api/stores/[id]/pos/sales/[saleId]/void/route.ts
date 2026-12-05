import type { NextRequest } from 'next/server';
import { posVoidRequestSchema } from '@/lib/contracts';
import { handleRouteError } from '@/lib/http';
import { voidSale } from '@/lib/pos-sales';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/stores/:id/pos/sales/:saleId/void  { approval: { approverId, pin }, reason } (Sprint 10, EP-34.US03.T03). Capability pos.sell; the manager PIN
 * approves. The same Pakistan day only, before any refund: the order is cancelled and its stock goes back once (compare-and-set). Cash paid back comes out
 * of the requester's open shift.
 *
 *   200 { sale, receipt }   400 { field }   401   403 PIN_INVALID   404 POS_SALE_NOT_FOUND   409 POS_VOID_NOT_ALLOWED | POS_SALE_CHANGED | SHIFT_NOT_OPEN | PIN_NOT_SET
 *   429 PIN_LOCKED
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string; saleId: string }> }): Promise<Response> {
  try {
    const { id, saleId } = await context.params;
    const { storeId, actor, body } = await prepareTeamRoute<{ approval: { approverId: string; pin: string }; reason: string }>(request, id, posVoidRequestSchema, 'pos.sell');
    return json(await voidSale(storeId, actor, saleId, body));
  } catch (err) {
    return handleRouteError(err);
  }
}
